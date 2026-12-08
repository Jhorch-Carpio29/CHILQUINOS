import type { Mentor, MentorInput, MentorPrivate, Report } from "@chaski/contracts";
import { canBeShared, provesStudies } from "../../domain/document";
import { contactBlockedReason, isSurelyAdult } from "../../domain/consent";
import { DomainError, notFound } from "../../domain/errors";
import { can } from "../../domain/permissions";
import type { AuditLog, Clock, Hasher, Mailer, UserRecord, UserRepository } from "../ports";
import type { ProfileRepository } from "./profile";

export type MentorStatus = Mentor["status"];
export interface MentorRecord
  extends Omit<Mentor, "whatsappUrl" | "contactBlockedReason" | "verifiedStudies" | "documents" | "hasLinks" | "canChat" | "canManage">,
    MentorPrivate {
  userId: string;
  whatsappNumber: string;
}

export interface MentorRepository {
  listByStatus(status: MentorStatus | null): Promise<MentorRecord[]>;
  get(id: string): Promise<MentorRecord | null>;
  getByUser(userId: string): Promise<MentorRecord | null>;
  upsert(record: MentorRecord): Promise<void>;
  /** La observación reemplaza a la anterior; sin ella queda vacía. */
  setStatus(id: string, status: MentorStatus, note?: string | null): Promise<void>;
  setFeatured(id: string, featured: boolean): Promise<void>;
  addView(id: string): Promise<void>;
  /** Cuenta una sola vez por persona y día. */
  addContact(mentorId: string, userId: string, day: string): Promise<void>;
  createReport(r: { id: string; mentorId: string; reporterId: string; reason: string }): Promise<void>;
  listReports(): Promise<Report[]>;
  closeReport(id: string): Promise<void>;
}

/** Quita los datos privados antes de devolver un mentor. */
function publicFields({ userId: _userId, whatsappNumber: _number, reviewNote: _note, views: _views, contacts: _contacts, files, ...rest }: MentorRecord) {
  const verifiedStudies = files.some((d) => d.status === "verificado" && provesStudies(d.kind));
  // Los enlaces y documentos permiten contactar o traen datos personales: se añaden solo a quien puede.
  const hasLinks = !!(rest.details.linkedin || rest.details.portfolio);
  return { ...rest, verifiedStudies, hasLinks, details: { ...rest.details, linkedin: "", portfolio: "" } };
}

export class MentorService {
  constructor(
    private readonly repo: MentorRepository,
    private readonly profiles: ProfileRepository,
    private readonly users: UserRepository,
    private readonly clock: Clock,
    private readonly hasher: Hasher,
    private readonly audit: AuditLog,
    private readonly mailer: Mailer,
    private readonly appOrigin: string,
  ) {}

  /** Nunca expone el número salvo, como enlace, a quien puede contactar. */
  private async present(m: MentorRecord, viewer: UserRecord | null): Promise<Mentor> {
    // El propio mentor y el equipo lo ven completo, para comprobar cómo queda.
    const full = !!viewer && (viewer.id === m.userId || can(viewer.roles, "mentor:moderate"));
    const blocked = full
      ? null
      : !viewer
        ? "Ingresa a tu cuenta para contactar mentores."
        : !can(viewer.roles, "mentor:contact")
          ? "El contacto es para cuentas de estudiante."
          : contactBlockedReason(await this.profiles.get(viewer.id), this.clock.now());
    const trusted = blocked === null;
    const url =
      trusted && m.status === "aprobado"
        ? `https://wa.me/${m.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent("Hola, te escribo desde Chaski.")}`
        : null;
    // Lo compartido se anuncia a todos; abrirlo (y ver su título) exige el mismo permiso que el contacto.
    const documents = m.files
      .filter((d) => d.shared && d.status !== "rechazado" && canBeShared(d.kind))
      .map((d) => ({ id: d.id, kind: d.kind, title: trusted ? d.title : "", url: trusted ? d.url : null, verified: d.status === "verificado" }));
    const shown = publicFields(m);
    return {
      ...shown,
      details: trusted ? m.details : shown.details,
      documents,
      whatsappUrl: url,
      contactBlockedReason: blocked,
      canChat: trusted && !full && m.status === "aprobado",
      canManage: full,
    };
  }

  async list() {
    const rows = await this.repo.listByStatus("aprobado");
    // En el listado no se entrega el contacto: solo en el perfil.
    const items: Mentor[] = rows.map((m) => ({ ...publicFields(m), documents: [], whatsappUrl: null, contactBlockedReason: null, canChat: false, canManage: false }));
    return { items, total: items.length };
  }

  async get(id: string, viewer: UserRecord | null) {
    const m = await this.repo.get(id);
    const isStaff = !!viewer && can(viewer.roles, "mentor:moderate");
    // El dueño y la moderación pueden ver la vista previa de un perfil no publicado.
    if (!m || (m.status !== "aprobado" && m.userId !== viewer?.id && !isStaff)) throw notFound("Mentor no encontrado");
    if (m.status === "aprobado" && m.userId !== viewer?.id && !isStaff) await this.repo.addView(m.id);
    return this.present(m, viewer);
  }

  /** Registra que alguien autorizado abrió el WhatsApp del mentor. */
  async contact(mentorId: string, viewer: UserRecord) {
    const m = await this.repo.get(mentorId);
    if (!m || m.status !== "aprobado") throw notFound("Mentor no encontrado");
    const { whatsappUrl, canManage } = await this.present(m, viewer);
    if (!whatsappUrl) throw new DomainError("CONTACT_BLOCKED", "Todavía no puedes contactar mentores", 403);
    if (!canManage) await this.repo.addContact(m.id, viewer.id, this.clock.now().toISOString().slice(0, 10));
  }

  async mine(userId: string) {
    const m = await this.repo.getByUser(userId);
    if (!m) return { mentor: null };
    const { userId: _userId, ...mine } = m;
    return { mentor: mine };
  }

  async saveMine(user: UserRecord, input: MentorInput) {
    const { birthYear, ...data } = input;
    const profile = await this.profiles.get(user.id);
    // Quien ya declaró ser menor no puede cambiar su edad desde el formulario de mentor.
    const declared = profile?.birthYear ?? birthYear;
    if (!isSurelyAdult(declared, this.clock.now()) || !isSurelyAdult(birthYear, this.clock.now())) {
      throw new DomainError("MENTOR_ADULT_ONLY", "Para ser mentor debes ser mayor de edad", 403);
    }
    if (profile?.birthYear == null) {
      await this.profiles.save(user.id, {
        schoolYear: null, interests: [], monthlyBudgetPen: null, wantsToLeave: null, guardianEmail: null, guardianConsentAt: null,
        ...profile,
        birthYear,
      });
    }
    const current = await this.repo.getByUser(user.id);
    if (current?.status === "suspendido") throw new DomainError("MENTOR_SUSPENDED", "Tu perfil está suspendido", 403);
    // Todo cambio vuelve a revisión: nadie altera un perfil aprobado sin control.
    const record: MentorRecord = {
      ...data,
      photoUrl: current?.photoUrl ?? null,
      id: current?.id ?? this.hasher.id(),
      userId: user.id,
      status: "pendiente",
      featured: current?.featured ?? false,
      reviewNote: null,
      views: current?.views ?? 0,
      contacts: current?.contacts ?? 0,
      files: current?.files ?? [],
    };
    await this.repo.upsert(record);
    await this.users.addRole(user.id, "mentor");
    await this.audit.record({ actorId: user.id, action: current ? "update" : "apply", entity: "mentor", entityId: record.id });
    return this.mine(user.id);
  }

  async setPaused(userId: string, paused: boolean) {
    const m = await this.repo.getByUser(userId);
    if (!m) throw notFound("No tienes perfil de mentor");
    const allowed = paused ? m.status === "aprobado" : m.status === "pausado";
    if (!allowed) throw new DomainError("INVALID_STATUS", "No se puede cambiar el estado actual", 409);
    await this.repo.setStatus(m.id, paused ? "pausado" : "aprobado");
    return this.mine(userId);
  }

  async report(reporterId: string, mentorId: string, reason: string) {
    if (!(await this.repo.get(mentorId))) throw notFound("Mentor no encontrado");
    await this.repo.createReport({ id: this.hasher.id(), mentorId, reporterId, reason });
  }

  async moderationList() {
    return { items: await this.repo.listByStatus(null), reports: await this.repo.listReports() };
  }

  async moderate(actorId: string, mentorId: string, status: MentorStatus, note?: string) {
    const m = await this.repo.get(mentorId);
    if (!m) throw notFound("Mentor no encontrado");
    const clean = status === "aprobado" ? null : note?.trim() || null;
    await this.repo.setStatus(mentorId, status, clean);
    // Un perfil que deja de estar publicado pierde el destacado.
    if (status !== "aprobado" && m.featured) await this.repo.setFeatured(mentorId, false);
    await this.audit.record({ actorId, action: `status:${status}`, entity: "mentor", entityId: mentorId });
    await this.tellMentor(m, status, clean);
  }

  async setFeatured(actorId: string, mentorId: string, featured: boolean) {
    const m = await this.repo.get(mentorId);
    if (!m) throw notFound("Mentor no encontrado");
    if (featured && m.status !== "aprobado") throw new DomainError("NOT_PUBLISHED", "Solo se destacan perfiles publicados", 409);
    await this.repo.setFeatured(mentorId, featured);
    await this.audit.record({ actorId, action: featured ? "feature" : "unfeature", entity: "mentor", entityId: mentorId });
  }

  /** El correo es un extra: si falla, la decisión ya quedó guardada y visible en su panel. */
  private async tellMentor(m: MentorRecord, status: MentorStatus, note: string | null) {
    const subject =
      status === "aprobado" ? "Tu perfil de mentor ya está publicado" : status === "suspendido" ? "Tu perfil de mentor fue suspendido" : note ? "Tu perfil de mentor necesita cambios" : null;
    if (!subject) return;
    try {
      const owner = await this.users.findById(m.userId);
      if (!owner) return;
      const escape = (v: string) => v.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
      await this.mailer.send(
        owner.email,
        subject,
        `<p>Hola, ${escape(m.displayName)}.</p><p>${subject}.</p>${note ? `<p><strong>Observación:</strong> ${escape(note)}</p>` : ""}<p><a href="${this.appOrigin}/ser-mentor">Ver mi perfil en Chaski</a></p>`,
      );
    } catch (error) {
      console.error("No se pudo avisar al mentor", error);
    }
  }

  async closeReport(actorId: string, reportId: string) {
    await this.repo.closeReport(reportId);
    await this.audit.record({ actorId, action: "close", entity: "report", entityId: reportId });
  }
}
