import type { Enrollee, EnrollmentStatus } from "@chaski/contracts";
import type { CourseRecord, CourseRepository, CourseRow, MaterialRecord } from "../application/use-cases/courses";
import type { GalleryRecord, GalleryRepository } from "../application/use-cases/gallery";

export class D1GalleryRepository implements GalleryRepository {
  constructor(private readonly db: D1Database) {}

  async list() {
    const rows = await this.db
      .prepare("SELECT id, kind, file_key AS key, video_id AS videoId, caption, created_at AS createdAt FROM gallery_items ORDER BY position, created_at")
      .all<GalleryRecord>();
    return rows.results;
  }
  async add(i: GalleryRecord) {
    await this.db
      .prepare("INSERT INTO gallery_items (id, kind, file_key, video_id, caption, created_at, position) VALUES (?,?,?,?,?,?, (SELECT COALESCE(MAX(position),0)+1 FROM gallery_items))")
      .bind(i.id, i.kind, i.key, i.videoId, i.caption, i.createdAt)
      .run();
  }
  async remove(id: string) {
    await this.db.prepare("DELETE FROM gallery_items WHERE id = ?").bind(id).run();
  }
  async setCaption(id: string, caption: string | null) {
    await this.db.prepare("UPDATE gallery_items SET caption = ? WHERE id = ?").bind(caption, id).run();
  }
  async reorder(ids: string[]) {
    if (!ids.length) return;
    await this.db.batch(ids.map((id, i) => this.db.prepare("UPDATE gallery_items SET position = ? WHERE id = ?").bind(i + 1, id)));
  }
}

type Row = Record<string, unknown>;
const COURSE = `SELECT c.*,
  (SELECT COUNT(*) FROM course_materials m WHERE m.course_id = c.id) AS materials,
  (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'activa') AS active,
  (SELECT COUNT(*) FROM enrollments e WHERE e.course_id = c.id AND e.status = 'pendiente') AS pending
  FROM courses c`;

const toCourse = (r: Row): CourseRow => ({
  id: r.id as string,
  kind: r.kind as CourseRow["kind"],
  title: r.title as string,
  summary: r.summary as string,
  description: r.description as string,
  category: r.category as string,
  level: r.level as string,
  modality: r.modality as CourseRow["modality"],
  schedule: r.schedule as string,
  startsOn: r.starts_on as string | null,
  price: r.price as string,
  instructor: r.instructor as string,
  whatsappNumber: r.whatsapp_number as string,
  learnings: JSON.parse(r.learnings as string) as string[],
  published: !!r.published,
  featured: !!r.featured,
  coverKey: r.cover_key as string | null,
  createdAt: r.created_at as string,
  liveUrl: r.live_url as string,
  materials: r.materials as number,
  active: r.active as number,
  pending: r.pending as number,
});

const toMaterial = (r: Row): MaterialRecord => ({
  id: r.id as string,
  courseId: r.course_id as string,
  section: r.section as string,
  title: r.title as string,
  kind: r.kind as MaterialRecord["kind"],
  description: r.description as string,
  free: !!r.free,
  url: r.url as string,
  key: r.file_key as string | null,
  fileName: r.file_name as string | null,
  size: r.size as number,
  opens: r.opens as number,
});

export class D1CourseRepository implements CourseRepository {
  constructor(private readonly db: D1Database) {}

  async list() {
    return (await this.db.prepare(`${COURSE} ORDER BY c.featured DESC, c.created_at DESC`).all<Row>()).results.map(toCourse);
  }
  async get(id: string) {
    const row = await this.db.prepare(`${COURSE} WHERE c.id = ?`).bind(id).first<Row>();
    return row ? toCourse(row) : null;
  }
  async save(c: CourseRecord) {
    await this.db
      .prepare(
        `INSERT INTO courses (id, kind, title, summary, description, category, level, modality, schedule, starts_on, price, instructor,
           whatsapp_number, learnings, published, featured, cover_key, created_at, live_url)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, title=excluded.title, summary=excluded.summary, description=excluded.description,
           category=excluded.category, level=excluded.level, modality=excluded.modality, schedule=excluded.schedule, starts_on=excluded.starts_on,
           price=excluded.price, instructor=excluded.instructor, whatsapp_number=excluded.whatsapp_number, learnings=excluded.learnings,
           published=excluded.published, featured=excluded.featured, live_url=excluded.live_url`,
      )
      .bind(
        c.id, c.kind, c.title, c.summary, c.description, c.category, c.level, c.modality, c.schedule, c.startsOn, c.price, c.instructor,
        c.whatsappNumber, JSON.stringify(c.learnings), c.published ? 1 : 0, c.featured ? 1 : 0, c.coverKey, c.createdAt, c.liveUrl,
      )
      .run();
  }
  async setCover(id: string, key: string | null) {
    await this.db.prepare("UPDATE courses SET cover_key = ? WHERE id = ?").bind(key, id).run();
  }
  async remove(id: string) {
    await this.db.prepare("DELETE FROM courses WHERE id = ?").bind(id).run();
  }

  async materials(courseId: string) {
    const rows = await this.db.prepare("SELECT * FROM course_materials WHERE course_id = ? ORDER BY position").bind(courseId).all<Row>();
    return rows.results.map(toMaterial);
  }
  async material(id: string) {
    const row = await this.db.prepare("SELECT * FROM course_materials WHERE id = ?").bind(id).first<Row>();
    return row ? toMaterial(row) : null;
  }
  async addMaterial(m: MaterialRecord) {
    await this.db
      .prepare(
        `INSERT INTO course_materials (id, course_id, section, title, kind, description, free, url, file_key, file_name, size, position)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,?10,?11, (SELECT COALESCE(MAX(position),0)+1 FROM course_materials WHERE course_id = ?2))`,
      )
      .bind(m.id, m.courseId, m.section, m.title, m.kind, m.description, m.free ? 1 : 0, m.url, m.key, m.fileName, m.size)
      .run();
  }
  async updateMaterial(m: MaterialRecord) {
    await this.db
      .prepare("UPDATE course_materials SET section=?, title=?, kind=?, description=?, free=?, url=? WHERE id=?")
      .bind(m.section, m.title, m.kind, m.description, m.free ? 1 : 0, m.url, m.id)
      .run();
  }
  async removeMaterial(id: string) {
    await this.db.prepare("DELETE FROM course_materials WHERE id = ?").bind(id).run();
  }
  async reorderMaterials(courseId: string, ids: string[]) {
    if (!ids.length) return;
    await this.db.batch(ids.map((id, i) => this.db.prepare("UPDATE course_materials SET position = ? WHERE id = ? AND course_id = ?").bind(i + 1, id, courseId)));
  }

  async enrollment(courseId: string, userId: string) {
    const row = await this.db.prepare("SELECT status FROM enrollments WHERE course_id = ? AND user_id = ?").bind(courseId, userId).first<{ status: EnrollmentStatus }>();
    return row?.status ?? null;
  }
  async enroll(courseId: string, userId: string, status: EnrollmentStatus, at: string) {
    await this.db
      .prepare("INSERT INTO enrollments (course_id, user_id, status, created_at) VALUES (?,?,?,?) ON CONFLICT(course_id, user_id) DO UPDATE SET status = excluded.status")
      .bind(courseId, userId, status, at)
      .run();
  }
  async unenroll(courseId: string, userId: string) {
    await this.db.prepare("DELETE FROM enrollments WHERE course_id = ? AND user_id = ?").bind(courseId, userId).run();
  }
  async enrollees(courseId: string) {
    const rows = await this.db
      .prepare(
        `SELECT e.user_id AS userId, u.name, u.email, e.status, e.created_at AS createdAt,
           (SELECT COUNT(*) FROM material_progress p JOIN course_materials m ON m.id = p.material_id WHERE m.course_id = e.course_id AND p.user_id = e.user_id) AS done
         FROM enrollments e JOIN users u ON u.id = e.user_id WHERE e.course_id = ? ORDER BY e.status DESC, e.created_at`,
      )
      .bind(courseId)
      .all<Enrollee>();
    return rows.results;
  }
  async myCourses(userId: string) {
    const rows = await this.db
      .prepare(
        `SELECT e.course_id AS courseId, e.status,
           (SELECT COUNT(*) FROM material_progress p JOIN course_materials m ON m.id = p.material_id WHERE m.course_id = e.course_id AND p.user_id = e.user_id) AS done
         FROM enrollments e WHERE e.user_id = ? ORDER BY e.created_at DESC`,
      )
      .bind(userId)
      .all<{ courseId: string; status: EnrollmentStatus; done: number }>();
    return rows.results;
  }

  async addOpen(materialId: string) {
    await this.db.prepare("UPDATE course_materials SET opens = opens + 1 WHERE id = ?").bind(materialId).run();
  }
  async library() {
    const rows = await this.db
      .prepare(
        `SELECT m.*, c.title AS course_title, c.category FROM course_materials m JOIN courses c ON c.id = m.course_id
         WHERE m.free = 1 AND c.published = 1 ORDER BY c.created_at DESC, m.position LIMIT 300`,
      )
      .all<Row>();
    return rows.results.map((r) => ({ ...toMaterial(r), courseTitle: r.course_title as string, category: r.category as string }));
  }

  async done(courseId: string, userId: string) {
    const rows = await this.db
      .prepare("SELECT p.material_id AS id FROM material_progress p JOIN course_materials m ON m.id = p.material_id WHERE m.course_id = ? AND p.user_id = ?")
      .bind(courseId, userId)
      .all<{ id: string }>();
    return rows.results.map((r) => r.id);
  }
  async setDone(materialId: string, userId: string, done: boolean) {
    const sql = done
      ? "INSERT OR IGNORE INTO material_progress (material_id, user_id) VALUES (?,?)"
      : "DELETE FROM material_progress WHERE material_id = ? AND user_id = ?";
    await this.db.prepare(sql).bind(materialId, userId).run();
  }
}
