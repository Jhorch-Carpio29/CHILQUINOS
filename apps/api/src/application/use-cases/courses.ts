import type {
  AdminCourse,
  Course,
  CourseDetail,
  CourseInput,
  Enrollee,
  EnrollmentStatus,
  LibraryItem,
  Material,
  MaterialInput,
  MaterialKind,
  MyCourse,
} from "@chaski/contracts";
import { contactBlockedReason } from "../../domain/consent";
import { DomainError, notFound } from "../../domain/errors";
import { fileUrl, readImage } from "../../domain/image";
import { readMaterialFile } from "../../domain/media";
import { can } from "../../domain/permissions";
import type { AuditLog, ByteRange, Clock, FileStorage, Hasher, Mailer, UserRecord } from "../ports";
import type { ProfileRepository } from "./profile";

export type CourseRecord = CourseInput & { id: string; coverKey: string | null; createdAt: string };
export type CourseRow = CourseRecord & { materials: number; active: number; pending: number };

export interface MaterialRecord {
  id: string;
  courseId: string;
  section: string;
  title: string;
  kind: MaterialKind;
  description: string;
  free: boolean;
  url: string;
  key: string | null;
  fileName: string | null;
  size: number;
  opens?: number;
}

export interface CourseRepository {
  /** Destacados primero y luego los más nuevos. */
  list(): Promise<CourseRow[]>;
  get(id: string): Promise<CourseRow | null>;
  save(course: CourseRecord): Promise<void>;
  setCover(id: string, key: string | null): Promise<void>;
  remove(id: string): Promise<void>;

  materials(courseId: string): Promise<MaterialRecord[]>;
  material(id: string): Promise<MaterialRecord | null>;
  addMaterial(material: MaterialRecord): Promise<void>;
  updateMaterial(material: MaterialRecord): Promise<void>;
  removeMaterial(id: string): Promise<void>;
  reorderMaterials(courseId: string, ids: string[]): Promise<void>;

  enrollment(courseId: string, userId: string): Promise<EnrollmentStatus | null>;
  enroll(courseId: string, userId: string, status: EnrollmentStatus, at: string): Promise<void>;
  unenroll(courseId: string, userId: string): Promise<void>;
  enrollees(courseId: string): Promise<Enrollee[]>;
  myCourses(userId: string): Promise<{ courseId: string; status: EnrollmentStatus; done: number }[]>;

  addOpen(materialId: string): Promise<void>;
  /** Muestras libres de cursos publicados, lo más nuevo primero. */
  library(): Promise<(MaterialRecord & { courseTitle: string; category: string })[]>;

  done(courseId: string, userId: string): Promise<string[]>;
  setDone(materialId: string, userId: string, done: boolean): Promise<void>;
}

const isManager = (viewer: UserRecord | null) => !!viewer && can(viewer.roles, "courses:write");

const present = (c: CourseRow): Course => ({
  id: c.id, kind: c.kind, title: c.title, summary: c.summary, description: c.description, category: c.category, level: c.level,
  modality: c.modality, schedule: c.schedule, startsOn: c.startsOn, price: c.price, instructor: c.instructor,
  learnings: c.learnings, published: c.published, featured: c.featured, coverUrl: fileUrl(c.coverKey), materials: c.materials,
});

const escape = (s: string) => s.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);

/** Cursos, talleres y servicios que ofrece administración. */
export class CourseService {
  constructor(
    private readonly repo: CourseRepository,
    private readonly profiles: ProfileRepository,
    private readonly users: { findById(id: string): Promise<UserRecord | null> },
    private readonly files: FileStorage | null,
    private readonly clock: Clock,
    private readonly hasher: Hasher,
    private readonly audit: AuditLog,
    private readonly mailer: Mailer,
    private readonly appOrigin: string,
  ) {}

  /* ── Público ── */

  async list() {
    const items = (await this.repo.list()).filter((c) => c.published).map(present);
    return { items, total: items.length };
  }

  async get(id: string, viewer: UserRecord | null): Promise<CourseDetail> {
    const course = await this.visible(id, viewer);
    const manager = isManager(viewer);
    const enrollment = viewer ? await this.repo.enrollment(id, viewer.id) : null;
    const done = new Set(viewer ? await this.repo.done(id, viewer.id) : []);
    const items: Material[] = (await this.repo.materials(id)).map((m) => {
      const open = manager || m.free || enrollment === "activa";
      return {
        id: m.id, section: m.section, title: m.title, kind: m.kind, description: m.description, free: m.free, size: m.size,
        isFile: !!m.key,
        url: !open ? null : m.key ? `/v1/files/materials/${m.id}` : m.url,
        done: done.has(m.id),
        opens: manager ? (m.opens ?? 0) : 0,
      };
    });

    // El número se entrega con la misma regla que el de los mentores: protege a los menores.
    let whatsappUrl: string | null = null;
    let blocked: string | null = null;
    if (course.whatsappNumber) {
      if (!viewer) blocked = "Ingresa para escribir por WhatsApp.";
      else if (!manager) blocked = contactBlockedReason(await this.profiles.get(viewer.id), this.clock.now());
      if (!blocked) {
        const text = encodeURIComponent(`Hola, vi "${course.title}" en Chaski y quiero más información.`);
        whatsappUrl = `https://wa.me/${course.whatsappNumber.slice(1)}?text=${text}`;
      }
    }
    const liveUrl = course.liveUrl && (manager || enrollment === "activa") ? course.liveUrl : null;
    return { ...present(course), items, enrollment, whatsappUrl, contactBlockedReason: blocked, hasLive: !!course.liveUrl, liveUrl };
  }

  async cover(id: string, file: string) {
    const key = `courses/${id}/${file}`;
    const course = await this.repo.get(id);
    const stored = course?.coverKey === key ? await this.storage().get(key) : null;
    if (!stored) throw notFound("Imagen no encontrada");
    return stored;
  }

  /** Entrega el archivo solo a quien puede abrirlo. */
  async materialFile(id: string, viewer: UserRecord | null, range?: ByteRange) {
    const material = await this.repo.material(id);
    const course = material && (await this.repo.get(material.courseId));
    const manager = isManager(viewer);
    const open =
      !!material && !!course &&
      (manager || (course.published && (material.free || (!!viewer && (await this.repo.enrollment(course.id, viewer.id)) === "activa"))));
    const stored = open && material.key ? await this.storage().get(material.key, range) : null;
    if (!stored) throw notFound("Archivo no encontrado");
    // Un video llega en varios pedazos: se cuenta una vez, al pedir el comienzo.
    if (!manager && (!range || ("offset" in range && range.offset === 0))) await this.repo.addOpen(id);
    return { stored, fileName: material!.fileName ?? "material", free: material!.free };
  }

  /** Biblioteca abierta: todo lo marcado como muestra libre. */
  async library() {
    const items: LibraryItem[] = (await this.repo.library()).map((m) => ({
      id: m.id, title: m.title, kind: m.kind, description: m.description, size: m.size, isFile: !!m.key,
      url: m.key ? `/v1/files/materials/${m.id}` : m.url,
      courseId: m.courseId, courseTitle: m.courseTitle, category: m.category,
    }));
    return { items };
  }

  /* ── Estudiantes ── */

  async enroll(id: string, viewer: UserRecord) {
    const course = await this.visible(id, null);
    if (course.kind === "servicio") throw new DomainError("NOT_ENROLLABLE", "Para un servicio, escríbenos por WhatsApp", 409);
    if (await this.repo.enrollment(id, viewer.id)) return this.get(id, viewer);
    // Lo gratuito se abre al instante; lo pagado espera a que administración lo active.
    await this.repo.enroll(id, viewer.id, course.price ? "pendiente" : "activa", this.clock.now().toISOString());
    return this.get(id, viewer);
  }

  async leave(id: string, viewer: UserRecord) {
    await this.repo.unenroll(id, viewer.id);
  }

  async setDone(materialId: string, viewer: UserRecord, done: boolean) {
    const material = await this.repo.material(materialId);
    if (!material || (await this.repo.enrollment(material.courseId, viewer.id)) !== "activa") throw notFound("Material no encontrado");
    await this.repo.setDone(materialId, viewer.id, done);
  }

  async mine(userId: string) {
    const rows = await this.repo.myCourses(userId);
    const all = new Map((await this.repo.list()).map((c) => [c.id, c]));
    const items: MyCourse[] = rows.flatMap((r) => {
      const course = all.get(r.courseId);
      return course?.published ? [{ ...present(course), enrollment: r.status, done: r.done }] : [];
    });
    return { items };
  }

  /* ── Administración ── */

  async adminList() {
    const items: AdminCourse[] = (await this.repo.list()).map((c) => ({
      ...present(c), whatsappNumber: c.whatsappNumber, liveUrl: c.liveUrl, active: c.active, pending: c.pending,
    }));
    return { items };
  }

  async create(actorId: string, input: CourseInput) {
    const id = this.hasher.id();
    await this.repo.save({ ...input, id, coverKey: null, createdAt: this.clock.now().toISOString() });
    await this.audit.record({ actorId, action: "create", entity: "course", entityId: id });
    return { id };
  }

  async update(actorId: string, id: string, input: CourseInput) {
    const current = await this.find(id);
    await this.repo.save({ ...input, id, coverKey: current.coverKey, createdAt: current.createdAt });
    await this.audit.record({ actorId, action: "update", entity: "course", entityId: id });
    return { id };
  }

  async remove(actorId: string, id: string) {
    const course = await this.find(id);
    const keys = [course.coverKey, ...(await this.repo.materials(id)).map((m) => m.key)];
    await this.repo.remove(id);
    for (const key of keys) if (key) await this.files?.delete(key);
    await this.audit.record({ actorId, action: "delete", entity: "course", entityId: id });
  }

  async setCover(actorId: string, id: string, bytes: Uint8Array) {
    const files = this.storage();
    const type = readImage(bytes);
    const course = await this.find(id);
    const key = `courses/${id}/${this.hasher.id()}.${type.ext}`;
    await files.put(key, bytes, type.mime);
    await this.repo.setCover(id, key);
    if (course.coverKey) await files.delete(course.coverKey);
    await this.audit.record({ actorId, action: "update", entity: "course", entityId: id });
  }

  async addLink(actorId: string, courseId: string, input: MaterialInput) {
    await this.find(courseId);
    if (!input.url) throw new DomainError("INVALID", "Pega el enlace (https://…) o sube un archivo", 400);
    await this.insert(actorId, { ...input, id: this.hasher.id(), courseId, key: null, fileName: null, size: 0 });
  }

  async addFile(actorId: string, courseId: string, bytes: Uint8Array, input: MaterialInput, name: string) {
    const files = this.storage();
    const type = readMaterialFile(bytes, name);
    await this.find(courseId);
    const id = this.hasher.id();
    const key = `courses/${courseId}/m/${id}.${type.ext}`;
    await files.put(key, bytes, type.mime);
    const clean = name.replace(/[\\/:*?"<>|\r\n]/g, "").slice(-120) || `material.${type.ext}`;
    await this.insert(actorId, { ...input, url: "", id, courseId, key, fileName: clean, size: bytes.byteLength });
  }

  async updateMaterial(actorId: string, id: string, input: MaterialInput) {
    const current = await this.repo.material(id);
    if (!current) throw notFound("Material no encontrado");
    if (!current.key && !input.url) throw new DomainError("INVALID", "El enlace no puede quedar vacío", 400);
    await this.repo.updateMaterial({ ...current, ...input, url: current.key ? "" : input.url });
    await this.audit.record({ actorId, action: "update", entity: "material", entityId: id });
  }

  async removeMaterial(actorId: string, id: string) {
    const material = await this.repo.material(id);
    if (!material) return;
    await this.repo.removeMaterial(id);
    if (material.key) await this.files?.delete(material.key);
    await this.audit.record({ actorId, action: "delete", entity: "material", entityId: id });
  }

  async reorder(courseId: string, ids: string[]) {
    await this.repo.reorderMaterials(courseId, ids);
  }

  async enrollees(courseId: string) {
    await this.find(courseId);
    return { items: await this.repo.enrollees(courseId) };
  }

  async activate(actorId: string, courseId: string, userId: string) {
    const course = await this.find(courseId);
    if ((await this.repo.enrollment(courseId, userId)) !== "pendiente") return;
    await this.repo.enroll(courseId, userId, "activa", this.clock.now().toISOString());
    await this.audit.record({ actorId, action: "activate", entity: "course", entityId: courseId });
    // El correo es un extra: la inscripción ya quedó activa.
    try {
      const user = await this.users.findById(userId);
      if (user) {
        await this.mailer.send(
          user.email,
          "Tu inscripción en Chaski está activa",
          `<p>Ya puedes entrar a <strong>${escape(course.title)}</strong>.</p><p><a href="${this.appOrigin}/cursos/${courseId}">Abrir en Chaski</a></p>`,
        );
      }
    } catch (error) {
      console.error("No se pudo avisar la inscripción", error);
    }
  }

  async removeEnrollee(actorId: string, courseId: string, userId: string) {
    await this.repo.unenroll(courseId, userId);
    await this.audit.record({ actorId, action: "unenroll", entity: "course", entityId: courseId });
  }

  private async insert(actorId: string, material: MaterialRecord) {
    await this.repo.addMaterial(material);
    await this.audit.record({ actorId, action: "create", entity: "material", entityId: material.id });
  }

  private async find(id: string) {
    const course = await this.repo.get(id);
    if (!course) throw notFound("Curso no encontrado");
    return course;
  }

  /** Un borrador solo lo ve administración. */
  private async visible(id: string, viewer: UserRecord | null) {
    const course = await this.find(id);
    if (!course.published && !isManager(viewer)) throw notFound("Curso no encontrado");
    return course;
  }

  private storage(): FileStorage {
    if (!this.files) throw new DomainError("PHOTOS_OFF", "La subida de archivos todavía no está disponible", 409);
    return this.files;
  }
}
