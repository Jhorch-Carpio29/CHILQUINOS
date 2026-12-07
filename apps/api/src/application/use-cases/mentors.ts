import type { Mentor, MentorInput, Report } from "@chaski/contracts";
import { contactBlockedReason, isSurelyAdult } from "../../domain/consent";
import { DomainError, notFound } from "../../domain/errors";
import { can } from "../../domain/permissions";
import type { AuditLog, Clock, Hasher, UserRecord, UserRepository } from "../ports";
import type { ProfileRepository } from "./profile";

export type MentorStatus = Mentor["status"];
export interface MentorRecord extends Omit<Mentor, "whatsappUrl" | "contactBlockedReason"> {
  userId: string;
  whatsappNumber: string;
}

export interface MentorRepository {
  listByStatus(status: MentorStatus | null): Promise<MentorRecord[]>;
  get(id: string): Promise<MentorRecord | null>;
  getByUser(userId: string): Promise<MentorRecord | null>;
  upsert(record: MentorRecord): Promise<void>;
  setStatus(id: string, status: MentorStatus): Promise<void>;
  createReport(r: { id: string; mentorId: string; reporterId: string; reason: string }): Promise<void>;
  listReports(): Promise<Report[]>;
  closeReport(id: string): Promise<void>;
}

/** Quita los datos privados antes de devolver un mentor. */
function publicFields({ userId: _userId, whatsappNumber: _number, ...rest }: MentorRecord) {
  return rest;
}

export class MentorService {
  constructor(
    private readonly repo: MentorRepository,
    private readonly profiles: ProfileRepository,
    private readonly users: UserRepository,
    private readonly clock: Clock,
    private readonly hasher: Hasher,
    private readonly audit: AuditLog,
  ) {}

  /** Nunca expone el número salvo, como enlace, a quien puede contactar. */
  private async present(m: MentorRecord, viewer: UserRecord | null): Promise<Mentor> {
    const blocked =
      !viewer || !can(viewer.roles, "mentor:contact")
        ? "Ingresa a tu cuenta para contactar mentores."
        : contactBlockedReason(await this.profiles.get(viewer.id), this.clock.now());
    const url =
      blocked === null && m.status === "aprobado"
        ? `https://wa.me/${m.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent("Hola, te escribo desde Chaski.")}`
        : null;
    return { ...publicFields(m), whatsappUrl: url, contactBlockedReason: blocked };
  }

  async list() {
    const rows = await this.repo.listByStatus("aprobado");
    // En el listado no se entrega el contacto: solo en el perfil.
    const items: Mentor[] = rows.map((m) => ({ ...publicFields(m), whatsappUrl: null, contactBlockedReason: null }));
    return { items, total: items.length };
  }

  async get(id: string, viewer: UserRecord | null) {
    const m = await this.repo.get(id);
    if (!m || (m.status !== "aprobado" && m.userId !== viewer?.id)) throw notFound("Mentor no encontrado");
    return this.present(m, viewer);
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
    const record: MentorRecord = { ...data, photoUrl: current?.photoUrl ?? null, id: current?.id ?? this.hasher.id(), userId: user.id, status: "pendiente" };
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

  async moderate(actorId: string, mentorId: string, status: MentorStatus) {
    if (!(await this.repo.get(mentorId))) throw notFound("Mentor no encontrado");
    await this.repo.setStatus(mentorId, status);
    await this.audit.record({ actorId, action: `status:${status}`, entity: "mentor", entityId: mentorId });
  }

  async closeReport(actorId: string, reportId: string) {
    await this.repo.closeReport(reportId);
    await this.audit.record({ actorId, action: "close", entity: "report", entityId: reportId });
  }
}
