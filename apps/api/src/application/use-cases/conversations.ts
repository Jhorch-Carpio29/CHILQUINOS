import type { ChatMessage, Conversation, ConversationDetail, ConversationReport } from "@chaski/contracts";
import { contactBlockedReason } from "../../domain/consent";
import { DomainError, notFound } from "../../domain/errors";
import { fileUrl } from "../../domain/image";
import { can } from "../../domain/permissions";
import type { AuditLog, Clock, Hasher, Mailer, UserRecord } from "../ports";
import type { MentorRepository } from "./mentors";
import type { ProfileRepository } from "./profile";

export interface ConversationRecord {
  id: string;
  mentorId: string;
  mentorUserId: string;
  mentorName: string;
  mentorPhotoKey: string | null;
  studentId: string;
  studentName: string | null;
  lastMessage: string;
  lastAt: string;
  unreadStudent: number;
  unreadMentor: number;
  closedBy: string | null;
  reportReason: string | null;
}

export interface MessageRecord {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

export interface ConversationRepository {
  findId(mentorId: string, studentId: string): Promise<string | null>;
  create(c: { id: string; mentorId: string; studentId: string; at: string }): Promise<void>;
  get(id: string): Promise<ConversationRecord | null>;
  /** Donde la persona es el estudiante o el mentor, lo más reciente primero. */
  listFor(userId: string): Promise<ConversationRecord[]>;
  reported(): Promise<ConversationRecord[]>;
  /** En orden de envío. */
  messages(id: string): Promise<MessageRecord[]>;
  addMessage(message: MessageRecord): Promise<void>;
  markRead(id: string, asMentor: boolean, at: string): Promise<void>;
  setClosed(id: string, userId: string | null): Promise<void>;
  setReport(id: string, reason: string | null): Promise<void>;
}

/**
 * Mensajes privados entre un estudiante y un mentor. Con menores se exige la autorización del tutor,
 * y el equipo solo puede leer una conversación si alguien la reporta.
 */
export class ConversationService {
  constructor(
    private readonly repo: ConversationRepository,
    private readonly mentors: MentorRepository,
    private readonly profiles: ProfileRepository,
    private readonly users: { findById(id: string): Promise<UserRecord | null> },
    private readonly clock: Clock,
    private readonly hasher: Hasher,
    private readonly audit: AuditLog,
    private readonly mailer: Mailer,
    private readonly appOrigin: string,
  ) {}

  async list(viewer: UserRecord) {
    return { items: (await this.repo.listFor(viewer.id)).map((c) => this.present(c, viewer.id)) };
  }

  async unread(userId: string) {
    return (await this.repo.listFor(userId)).reduce((n, c) => n + (c.mentorUserId === userId ? c.unreadMentor : c.unreadStudent), 0);
  }

  /** El estudiante escribe por primera vez (o continúa) desde el perfil del mentor. */
  async start(mentorId: string, viewer: UserRecord, body: string) {
    const mentor = await this.mentors.get(mentorId);
    if (!mentor || mentor.status !== "aprobado") throw notFound("Mentor no encontrado");
    if (mentor.userId === viewer.id) throw new DomainError("OWN_PROFILE", "No puedes escribirte a ti mismo", 409);
    await this.assertStudent(viewer);
    let id = await this.repo.findId(mentorId, viewer.id);
    if (!id) {
      id = this.hasher.id();
      await this.repo.create({ id, mentorId, studentId: viewer.id, at: this.now() });
    }
    return this.send(id, viewer, body);
  }

  async send(id: string, viewer: UserRecord, body: string) {
    const c = await this.participant(id, viewer.id);
    if (c.closedBy) throw new DomainError("CONVERSATION_CLOSED", "Esta conversación está cerrada", 409);
    const asMentor = c.mentorUserId === viewer.id;
    if (asMentor) {
      const mentor = await this.mentors.get(c.mentorId);
      if (mentor?.status === "suspendido") throw new DomainError("MENTOR_SUSPENDED", "Tu perfil está suspendido", 403);
    } else {
      await this.assertStudent(viewer);
    }
    const at = this.now();
    // Un solo correo por tanda: solo si la otra persona no tenía nada sin leer.
    const waiting = asMentor ? c.unreadStudent : c.unreadMentor;
    await this.repo.addMessage({ id: this.hasher.id(), conversationId: id, senderId: viewer.id, body, createdAt: at });
    await this.repo.markRead(id, asMentor, at);
    if (!waiting) await this.notify(asMentor ? c.studentId : c.mentorUserId, id);
    return this.open(id, viewer);
  }

  async open(id: string, viewer: UserRecord): Promise<ConversationDetail> {
    const c = await this.repo.get(id);
    const mine = !!c && (c.studentId === viewer.id || c.mentorUserId === viewer.id);
    const reviewing = !!c?.reportReason && can(viewer.roles, "mentor:moderate");
    if (!c || (!mine && !reviewing)) throw notFound("Conversación no encontrada");
    if (mine) await this.repo.markRead(id, c.mentorUserId === viewer.id, this.now());
    const messages: ChatMessage[] = (await this.repo.messages(id)).map((m) => ({
      id: m.id, mine: m.senderId === viewer.id, fromMentor: m.senderId !== c.studentId, body: m.body, createdAt: m.createdAt,
    }));
    return { ...this.present(c, viewer.id), unread: 0, messages };
  }

  /** Cualquiera de los dos puede cerrar; solo quien cerró vuelve a abrir. */
  async setClosed(id: string, viewer: UserRecord, closed: boolean) {
    const c = await this.participant(id, viewer.id);
    if (c.closedBy && c.closedBy !== viewer.id) throw new DomainError("CONVERSATION_CLOSED", "La otra persona cerró la conversación", 409);
    await this.repo.setClosed(id, closed ? viewer.id : null);
    return this.open(id, viewer);
  }

  async report(id: string, viewer: UserRecord, reason: string) {
    const c = await this.participant(id, viewer.id);
    await this.repo.setReport(id, `${c.mentorUserId === viewer.id ? "Mentor" : "Estudiante"}: ${reason}`);
    await this.audit.record({ actorId: viewer.id, action: "report", entity: "conversation", entityId: id });
  }

  async reports() {
    const items: ConversationReport[] = (await this.repo.reported()).map((c) => ({
      id: c.id, mentorName: c.mentorName, studentName: c.studentName ?? "Estudiante", reason: c.reportReason!, lastAt: c.lastAt,
    }));
    return { items };
  }

  async resolve(actorId: string, id: string) {
    await this.repo.setReport(id, null);
    await this.audit.record({ actorId, action: "close", entity: "conversation", entityId: id });
  }

  private present(c: ConversationRecord, viewerId: string): Conversation {
    const asMentor = c.mentorUserId === viewerId;
    return {
      id: c.id,
      mentorId: c.mentorId,
      // La foto del estudiante no se comparte (hay menores): se muestran sus iniciales.
      otherName: asMentor ? (c.studentName ?? "Estudiante") : c.mentorName,
      otherPhoto: asMentor ? null : fileUrl(c.mentorPhotoKey),
      asMentor,
      lastMessage: c.lastMessage,
      lastAt: c.lastAt,
      unread: asMentor ? c.unreadMentor : c.unreadStudent,
      closed: !!c.closedBy,
      closedByMe: c.closedBy === viewerId,
    };
  }

  private async assertStudent(viewer: UserRecord) {
    const blocked = !can(viewer.roles, "mentor:contact")
      ? "El contacto es para cuentas de estudiante."
      : contactBlockedReason(await this.profiles.get(viewer.id), this.clock.now());
    if (blocked) throw new DomainError("CONTACT_BLOCKED", blocked, 403);
  }

  private async participant(id: string, userId: string) {
    const c = await this.repo.get(id);
    if (!c || (c.studentId !== userId && c.mentorUserId !== userId)) throw notFound("Conversación no encontrada");
    return c;
  }

  /** El correo no lleva el contenido; si falla, el mensaje ya quedó guardado. */
  private async notify(userId: string, id: string) {
    try {
      const user = await this.users.findById(userId);
      if (user) {
        await this.mailer.send(user.email, "Tienes un mensaje nuevo en Chaski", `<p>Te escribieron en Chaski.</p><p><a href="${this.appOrigin}/mensajes?c=${id}">Leer y responder</a></p>`);
      }
    } catch (error) {
      console.error("No se pudo avisar el mensaje", error);
    }
  }

  private now() {
    return this.clock.now().toISOString();
  }
}
