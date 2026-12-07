import type { DocumentInput, DocumentReview, MentorDocument } from "@chaski/contracts";
import { contactBlockedReason } from "../../domain/consent";
import { canBeShared, MAX_DOCUMENTS, readDocument } from "../../domain/document";
import { DomainError, notFound } from "../../domain/errors";
import { can } from "../../domain/permissions";
import type { AuditLog, Clock, FileStorage, Hasher, StoredFile, UserRecord } from "../ports";
import type { MentorRecord, MentorRepository } from "./mentors";
import type { ProfileRepository } from "./profile";

export type DocumentRecord = Omit<MentorDocument, "url"> & { mentorId: string; key: string };

export interface DocumentRepository {
  list(mentorId: string): Promise<DocumentRecord[]>;
  get(id: string): Promise<DocumentRecord | null>;
  add(doc: DocumentRecord): Promise<void>;
  remove(id: string): Promise<void>;
  setShared(id: string, shared: boolean): Promise<void>;
  setReview(id: string, status: MentorDocument["status"], note: string | null): Promise<void>;
}

export const documentUrl = (id: string) => `/v1/files/mentor-docs/${id}`;

/** Papeles del mentor: él los sube, moderación los verifica y se guardan en un bucket privado. */
export class MentorDocumentService {
  constructor(
    private readonly repo: DocumentRepository,
    private readonly mentors: MentorRepository,
    private readonly profiles: ProfileRepository,
    private readonly files: FileStorage | null,
    private readonly clock: Clock,
    private readonly hasher: Hasher,
    private readonly audit: AuditLog,
  ) {}

  async add(userId: string, bytes: Uint8Array, input: DocumentInput) {
    const files = this.storage();
    const type = readDocument(bytes);
    const mentor = await this.own(userId);
    const current = await this.repo.list(mentor.id);
    // Solo hay un CV: el nuevo reemplaza al anterior.
    const replaced = input.kind === "cv" ? current.filter((d) => d.kind === "cv") : [];
    if (current.length - replaced.length >= MAX_DOCUMENTS) {
      throw new DomainError("TOO_MANY_DOCUMENTS", `Puedes tener hasta ${MAX_DOCUMENTS} documentos. Quita uno primero.`, 409);
    }
    const id = this.hasher.id();
    const key = `mentor-docs/${mentor.id}/${id}.${type.ext}`;
    await files.put(key, bytes, type.mime);
    await this.repo.add({
      id,
      mentorId: mentor.id,
      key,
      kind: input.kind,
      title: input.title,
      mime: type.mime,
      size: bytes.byteLength,
      shared: input.shared && canBeShared(input.kind),
      status: "pendiente",
      note: null,
      createdAt: this.clock.now().toISOString(),
    });
    for (const old of replaced) await this.delete(old);
    await this.audit.record({ actorId: userId, action: "create", entity: "document", entityId: id });
  }

  async setShared(userId: string, id: string, shared: boolean) {
    const doc = await this.ownDocument(userId, id);
    if (shared && !canBeShared(doc.kind)) throw new DomainError("PRIVATE_DOCUMENT", "La constancia solo sirve para verificarte y no se comparte", 409);
    await this.repo.setShared(id, shared);
  }

  async remove(userId: string, id: string) {
    const doc = await this.ownDocument(userId, id);
    await this.delete(doc);
    await this.audit.record({ actorId: userId, action: "delete", entity: "document", entityId: id });
  }

  async review(actorId: string, id: string, { status, note }: DocumentReview) {
    if (!(await this.repo.get(id))) throw notFound("Documento no encontrado");
    await this.repo.setReview(id, status, status === "rechazado" ? note?.trim() || null : null);
    await this.audit.record({ actorId, action: `document:${status}`, entity: "document", entityId: id });
  }

  /** El dueño y moderación ven todo; los demás, solo lo compartido, verificado y si pueden contactar. */
  async read(id: string, viewer: UserRecord | null): Promise<StoredFile> {
    const doc = await this.repo.get(id);
    const mentor = doc && (await this.mentors.get(doc.mentorId));
    if (!doc || !mentor || !viewer || !(await this.allowed(doc, mentor, viewer))) throw notFound("Documento no encontrado");
    const stored = await this.storage().get(doc.key);
    if (!stored) throw notFound("Documento no encontrado");
    return stored;
  }

  private async allowed(doc: DocumentRecord, mentor: MentorRecord, viewer: UserRecord) {
    if (mentor.userId === viewer.id || can(viewer.roles, "mentor:moderate")) return true;
    return (
      doc.shared &&
      doc.status === "verificado" &&
      canBeShared(doc.kind) &&
      mentor.status === "aprobado" &&
      can(viewer.roles, "mentor:contact") &&
      contactBlockedReason(await this.profiles.get(viewer.id), this.clock.now()) === null
    );
  }

  private async delete(doc: DocumentRecord) {
    await this.repo.remove(doc.id);
    await this.files?.delete(doc.key);
  }

  private async own(userId: string) {
    const mentor = await this.mentors.getByUser(userId);
    if (!mentor) throw new DomainError("NO_MENTOR_PROFILE", "Primero guarda tu perfil de mentor", 409);
    return mentor;
  }

  private async ownDocument(userId: string, id: string) {
    const mentor = await this.own(userId);
    const doc = await this.repo.get(id);
    if (!doc || doc.mentorId !== mentor.id) throw notFound("Documento no encontrado");
    return doc;
  }

  private storage(): FileStorage {
    if (!this.files) throw new DomainError("PHOTOS_OFF", "La subida de archivos todavía no está disponible", 409);
    return this.files;
  }
}
