import { EMPTY_MENTOR_DETAILS, type MentorDocument, type Notification, type Profile, type Report } from "@chaski/contracts";
import { documentUrl, type DocumentRecord, type DocumentRepository } from "../application/use-cases/mentor-documents";
import type { DueFollow, FollowRepository } from "../application/use-cases/follows";
import type { MentorRecord, MentorRepository, MentorStatus } from "../application/use-cases/mentors";
import type { ProfileRepository } from "../application/use-cases/profile";
import { avatarUrl } from "../domain/avatar";

interface ProfileRow {
  birth_year: number | null;
  school_year: string | null;
  interests: string;
  monthly_budget_pen: number | null;
  wants_to_leave: number | null;
  guardian_email: string | null;
  guardian_consent_at: string | null;
}

export class D1ProfileRepository implements ProfileRepository {
  constructor(private readonly db: D1Database) {}

  async get(userId: string): Promise<Profile | null> {
    const r = await this.db.prepare("SELECT * FROM youth_profiles WHERE user_id = ?").bind(userId).first<ProfileRow>();
    if (!r) return null;
    return {
      birthYear: r.birth_year,
      schoolYear: r.school_year,
      interests: JSON.parse(r.interests) as string[],
      monthlyBudgetPen: r.monthly_budget_pen,
      wantsToLeave: r.wants_to_leave === null ? null : r.wants_to_leave === 1,
      guardianEmail: r.guardian_email,
      guardianConsentAt: r.guardian_consent_at,
    };
  }

  async save(userId: string, p: Profile) {
    await this.db
      .prepare(
        `INSERT INTO youth_profiles (user_id, birth_year, school_year, interests, monthly_budget_pen, wants_to_leave, guardian_email, guardian_consent_at)
         VALUES (?,?,?,?,?,?,?,?)
         ON CONFLICT(user_id) DO UPDATE SET birth_year=excluded.birth_year, school_year=excluded.school_year, interests=excluded.interests,
           monthly_budget_pen=excluded.monthly_budget_pen, wants_to_leave=excluded.wants_to_leave,
           guardian_email=excluded.guardian_email, guardian_consent_at=excluded.guardian_consent_at`,
      )
      .bind(
        userId, p.birthYear, p.schoolYear, JSON.stringify(p.interests), p.monthlyBudgetPen,
        p.wantsToLeave === null ? null : Number(p.wantsToLeave), p.guardianEmail, p.guardianConsentAt,
      )
      .run();
  }

  async createGuardianRequest(tokenHash: string, userId: string, email: string, expiresAt: string) {
    await this.db
      .prepare("INSERT INTO guardian_requests (token_hash, user_id, guardian_email, expires_at) VALUES (?,?,?,?)")
      .bind(tokenHash, userId, email, expiresAt)
      .run();
  }

  async consumeGuardianRequest(tokenHash: string, now: string) {
    // Solo vale si el tutor del enlace sigue siendo el tutor actual del perfil.
    const r = await this.db
      .prepare(
        `SELECT g.user_id FROM guardian_requests g
         JOIN youth_profiles p ON p.user_id = g.user_id AND p.guardian_email = g.guardian_email
         WHERE g.token_hash = ? AND g.used_at IS NULL AND g.expires_at > ?`,
      )
      .bind(tokenHash, now)
      .first<{ user_id: string }>();
    if (!r) return false;
    await this.db.batch([
      this.db.prepare("UPDATE guardian_requests SET used_at = ? WHERE token_hash = ?").bind(now, tokenHash),
      this.db.prepare("UPDATE youth_profiles SET guardian_consent_at = ? WHERE user_id = ?").bind(now, r.user_id),
    ]);
    return true;
  }
}

export class D1FollowRepository implements FollowRepository {
  constructor(private readonly db: D1Database) {}

  async youthRecipients() {
    const { results } = await this.db
      .prepare(
        `SELECT u.id, u.email, u.email_opt_in FROM users u
         JOIN user_roles r ON r.user_id = u.id AND r.role = 'joven' LIMIT 400`,
      )
      .all<{ id: string; email: string; email_opt_in: number }>();
    return results.map((r) => ({ userId: r.id, email: r.email, emailOptIn: r.email_opt_in === 1 }));
  }

  async getEmailOptIn(userId: string) {
    const r = await this.db.prepare("SELECT email_opt_in FROM users WHERE id = ?").bind(userId).first<{ email_opt_in: number }>();
    return r?.email_opt_in === 1;
  }

  async setEmailOptIn(userId: string, value: boolean) {
    await this.db.prepare("UPDATE users SET email_opt_in = ? WHERE id = ?").bind(Number(value), userId).run();
  }

  async follow(userId: string, opportunityId: string) {
    // El SELECT evita errores de clave foránea si la convocatoria no existe.
    await this.db
      .prepare("INSERT OR IGNORE INTO follows (user_id, opportunity_id) SELECT ?, id FROM opportunities WHERE id = ?")
      .bind(userId, opportunityId)
      .run();
  }

  async unfollow(userId: string, opportunityId: string) {
    await this.db.prepare("DELETE FROM follows WHERE user_id = ? AND opportunity_id = ?").bind(userId, opportunityId).run();
  }

  async followedIds(userId: string) {
    const { results } = await this.db
      .prepare("SELECT opportunity_id FROM follows WHERE user_id = ?")
      .bind(userId)
      .all<{ opportunity_id: string }>();
    return results.map((r) => r.opportunity_id);
  }

  async followsClosingFrom(today: string): Promise<DueFollow[]> {
    const { results } = await this.db
      .prepare(
        `SELECT f.user_id, u.email, u.email_opt_in, o.id AS opportunity_id, o.title, o.closes_at
         FROM follows f JOIN users u ON u.id = f.user_id JOIN opportunities o ON o.id = f.opportunity_id
         WHERE o.closes_at >= ?`,
      )
      .bind(today)
      .all<{ user_id: string; email: string; email_opt_in: number; opportunity_id: string; title: string; closes_at: string }>();
    return results.map((r) => ({
      userId: r.user_id,
      email: r.email,
      emailOptIn: r.email_opt_in === 1,
      opportunityId: r.opportunity_id,
      title: r.title,
      closesAt: r.closes_at,
    }));
  }

  async insertNotification(n: { id: string; userId: string; opportunityId: string; milestone: number; title: string }) {
    const r = await this.db
      .prepare("INSERT OR IGNORE INTO notifications (id, user_id, opportunity_id, milestone, title) VALUES (?,?,?,?,?)")
      .bind(n.id, n.userId, n.opportunityId, n.milestone, n.title)
      .run();
    return r.meta.changes > 0;
  }

  async listNotifications(userId: string): Promise<Notification[]> {
    const { results } = await this.db
      .prepare("SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50")
      .bind(userId)
      .all<{ id: string; opportunity_id: string; milestone: number; title: string; read_at: string | null; created_at: string }>();
    return results.map((r) => ({
      id: r.id,
      opportunityId: r.opportunity_id,
      milestone: r.milestone,
      title: r.title,
      readAt: r.read_at,
      createdAt: r.created_at,
    }));
  }

  async markRead(userId: string, id: string, now: string) {
    await this.db.prepare("UPDATE notifications SET read_at = ? WHERE id = ? AND user_id = ?").bind(now, id, userId).run();
  }

  async markEmailed(id: string, now: string) {
    await this.db.prepare("UPDATE notifications SET emailed_at = ? WHERE id = ?").bind(now, id).run();
  }
}

interface MentorRow {
  id: string;
  user_id: string;
  display_name: string;
  avatar_key: string | null;
  high_school: string | null;
  graduation_year: number | null;
  situation: MentorRecord["situation"];
  career: string;
  institution: string;
  city: string;
  story: string;
  real_costs: string | null;
  helps_with: string;
  schedule: string | null;
  languages: string;
  whatsapp_number: string;
  status: MentorStatus;
  featured: number;
  review_note: string | null;
  views: number;
  contacts: number;
  details: string | null;
}

interface DocumentRow {
  id: string;
  mentor_id: string;
  kind: DocumentRecord["kind"];
  title: string;
  file_key: string;
  mime: string;
  size: number;
  shared: number;
  status: DocumentRecord["status"];
  note: string | null;
  created_at: string;
}

const mapDocument = (r: DocumentRow): DocumentRecord => ({
  id: r.id, mentorId: r.mentor_id, key: r.file_key, kind: r.kind, title: r.title, mime: r.mime, size: r.size,
  shared: !!r.shared, status: r.status, note: r.note, createdAt: r.created_at,
});

/** Quita la clave de almacenamiento: fuera solo se usa la ruta del API. */
const toDocument = ({ key: _key, mentorId: _mentor, ...d }: DocumentRecord): MentorDocument => ({ ...d, url: documentUrl(d.id) });

const mapMentor = (r: MentorRow, files: MentorDocument[]): MentorRecord => ({
  details: { ...EMPTY_MENTOR_DETAILS, ...(r.details ? JSON.parse(r.details) : {}) },
  files,
  id: r.id,
  userId: r.user_id,
  displayName: r.display_name,
  photoUrl: avatarUrl(r.avatar_key),
  highSchool: r.high_school,
  graduationYear: r.graduation_year,
  situation: r.situation,
  career: r.career,
  institution: r.institution,
  city: r.city,
  story: r.story,
  realCosts: r.real_costs,
  helpsWith: JSON.parse(r.helps_with) as string[],
  schedule: r.schedule,
  languages: JSON.parse(r.languages) as string[],
  whatsappNumber: r.whatsapp_number,
  status: r.status,
  featured: !!r.featured,
  reviewNote: r.review_note,
  views: r.views,
  contacts: r.contacts,
});

// La foto del mentor es la de su cuenta.
const MENTOR_SELECT =
  "SELECT m.*, u.avatar_key, (SELECT COUNT(*) FROM mentor_contacts c WHERE c.mentor_id = m.id) AS contacts FROM mentors m JOIN users u ON u.id = m.user_id";

export class D1MentorRepository implements MentorRepository {
  constructor(private readonly db: D1Database) {}

  /** Añade a cada mentor sus documentos con una sola consulta. */
  private async withFiles(rows: MentorRow[]) {
    if (!rows.length) return [];
    const { results } = await this.db
      .prepare("SELECT * FROM mentor_documents WHERE mentor_id IN (SELECT value FROM json_each(?)) ORDER BY created_at")
      .bind(JSON.stringify(rows.map((r) => r.id)))
      .all<DocumentRow>();
    const docs = results.map(mapDocument);
    return rows.map((r) => mapMentor(r, docs.filter((d) => d.mentorId === r.id).map(toDocument)));
  }

  async listByStatus(status: MentorStatus | null) {
    const stmt = status
      ? this.db.prepare(`${MENTOR_SELECT} WHERE m.status = ? ORDER BY m.featured DESC, m.display_name LIMIT 200`).bind(status)
      : this.db.prepare(`${MENTOR_SELECT} ORDER BY m.status = 'pendiente' DESC, m.display_name LIMIT 200`);
    return this.withFiles((await stmt.all<MentorRow>()).results);
  }

  async get(id: string) {
    const r = await this.db.prepare(`${MENTOR_SELECT} WHERE m.id = ?`).bind(id).first<MentorRow>();
    return r ? (await this.withFiles([r]))[0]! : null;
  }

  async getByUser(userId: string) {
    const r = await this.db.prepare(`${MENTOR_SELECT} WHERE m.user_id = ?`).bind(userId).first<MentorRow>();
    return r ? (await this.withFiles([r]))[0]! : null;
  }

  async upsert(m: MentorRecord) {
    await this.db
      .prepare(
        `INSERT INTO mentors (id, user_id, display_name, high_school, graduation_year, career, institution, city, story, real_costs, helps_with, schedule, languages, whatsapp_number, status, situation, details)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(user_id) DO UPDATE SET display_name=excluded.display_name,
           high_school=excluded.high_school, graduation_year=excluded.graduation_year, career=excluded.career,
           institution=excluded.institution, city=excluded.city, story=excluded.story, real_costs=excluded.real_costs,
           helps_with=excluded.helps_with, schedule=excluded.schedule, languages=excluded.languages,
           whatsapp_number=excluded.whatsapp_number, status=excluded.status, situation=excluded.situation, details=excluded.details, review_note=NULL`,
      )
      .bind(
        m.id, m.userId, m.displayName, m.highSchool, m.graduationYear, m.career, m.institution, m.city, m.story,
        m.realCosts, JSON.stringify(m.helpsWith), m.schedule, JSON.stringify(m.languages), m.whatsappNumber, m.status, m.situation, JSON.stringify(m.details),
      )
      .run();
  }

  async setStatus(id: string, status: MentorStatus, note: string | null = null) {
    await this.db.prepare("UPDATE mentors SET status = ?, review_note = ? WHERE id = ?").bind(status, note, id).run();
  }

  async setFeatured(id: string, featured: boolean) {
    await this.db.prepare("UPDATE mentors SET featured = ? WHERE id = ?").bind(Number(featured), id).run();
  }

  async addView(id: string) {
    await this.db.prepare("UPDATE mentors SET views = views + 1 WHERE id = ?").bind(id).run();
  }

  async addContact(mentorId: string, userId: string, day: string) {
    await this.db.prepare("INSERT OR IGNORE INTO mentor_contacts (mentor_id, user_id, day) VALUES (?,?,?)").bind(mentorId, userId, day).run();
  }

  async createReport(r: { id: string; mentorId: string; reporterId: string; reason: string }) {
    await this.db
      .prepare("INSERT INTO reports (id, mentor_id, reporter_id, reason) VALUES (?,?,?,?)")
      .bind(r.id, r.mentorId, r.reporterId, r.reason)
      .run();
  }

  async listReports(): Promise<Report[]> {
    const { results } = await this.db
      .prepare(
        `SELECT r.*, m.display_name FROM reports r JOIN mentors m ON m.id = r.mentor_id
         WHERE r.status = 'abierto' ORDER BY r.created_at DESC LIMIT 100`,
      )
      .all<{ id: string; mentor_id: string; display_name: string; reason: string; status: string; created_at: string }>();
    return results.map((r) => ({
      id: r.id,
      mentorId: r.mentor_id,
      mentorName: r.display_name,
      reason: r.reason,
      status: r.status,
      createdAt: r.created_at,
    }));
  }

  async closeReport(id: string) {
    await this.db.prepare("UPDATE reports SET status = 'cerrado' WHERE id = ?").bind(id).run();
  }
}

export class D1DocumentRepository implements DocumentRepository {
  constructor(private readonly db: D1Database) {}

  async list(mentorId: string) {
    const { results } = await this.db.prepare("SELECT * FROM mentor_documents WHERE mentor_id = ? ORDER BY created_at").bind(mentorId).all<DocumentRow>();
    return results.map(mapDocument);
  }

  async get(id: string) {
    const r = await this.db.prepare("SELECT * FROM mentor_documents WHERE id = ?").bind(id).first<DocumentRow>();
    return r ? mapDocument(r) : null;
  }

  async add(d: DocumentRecord) {
    await this.db
      .prepare("INSERT INTO mentor_documents (id, mentor_id, kind, title, file_key, mime, size, shared, status, note, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
      .bind(d.id, d.mentorId, d.kind, d.title, d.key, d.mime, d.size, Number(d.shared), d.status, d.note, d.createdAt)
      .run();
  }

  async remove(id: string) {
    await this.db.prepare("DELETE FROM mentor_documents WHERE id = ?").bind(id).run();
  }

  async setShared(id: string, shared: boolean) {
    await this.db.prepare("UPDATE mentor_documents SET shared = ? WHERE id = ?").bind(Number(shared), id).run();
  }

  async setReview(id: string, status: DocumentRecord["status"], note: string | null) {
    await this.db.prepare("UPDATE mentor_documents SET status = ?, note = ? WHERE id = ?").bind(status, note, id).run();
  }
}
