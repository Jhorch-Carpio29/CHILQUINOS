import type { Role } from "@chaski/contracts";
import type {
  AuditLog,
  AuditReader,
  CredentialRepository,
  Hasher,
  OtpRepository,
  SessionRepository,
  UserRecord,
  UserRepository,
} from "../application/ports";
import type { CatalogRepository, OpportunityRow } from "../application/use-cases/catalog";
import type { AuditEntry, OpportunityQuery } from "@chaski/contracts";
import type { CoverRepository } from "../application/use-cases/covers";
import { fileUrl } from "../domain/image";
import { daysUntil } from "../domain/milestones";

interface UserRow {
  id: string;
  email: string;
  name: string | null;
  created_at: string;
  blocked_at: string | null;
}

async function withRoles(db: D1Database, rows: UserRow[]): Promise<UserRecord[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const marks = ids.map(() => "?").join(",");
  const { results } = await db
    .prepare(`SELECT user_id, role FROM user_roles WHERE user_id IN (${marks})`)
    .bind(...ids)
    .all<{ user_id: string; role: Role }>();
  return rows.map((r) => ({
    id: r.id,
    email: r.email,
    name: r.name,
    createdAt: r.created_at,
    blocked: !!r.blocked_at,
    roles: results.filter((x) => x.user_id === r.id).map((x) => x.role),
  }));
}

export class D1UserRepository implements UserRepository, CredentialRepository {
  constructor(private readonly db: D1Database, private readonly hasher: Hasher) {}

  async findByEmail(email: string) {
    const row = await this.db.prepare("SELECT * FROM users WHERE email = ?").bind(email).first<UserRow>();
    return row ? (await withRoles(this.db, [row]))[0] ?? null : null;
  }
  async findById(id: string) {
    const row = await this.db.prepare("SELECT * FROM users WHERE id = ?").bind(id).first<UserRow>();
    return row ? (await withRoles(this.db, [row]))[0] ?? null : null;
  }
  async create(email: string) {
    const id = this.hasher.id();
    await this.db.prepare("INSERT INTO users (id, email) VALUES (?, ?)").bind(id, email).run();
    return (await this.findById(id))!;
  }
  async count() {
    const r = await this.db.prepare("SELECT COUNT(*) AS n FROM users").first<{ n: number }>();
    return r?.n ?? 0;
  }
  async addRole(userId: string, role: Role) {
    await this.db.prepare("INSERT OR IGNORE INTO user_roles (user_id, role) VALUES (?, ?)").bind(userId, role).run();
  }
  async setRoles(userId: string, roles: Role[]) {
    const stmts = [
      this.db.prepare("DELETE FROM user_roles WHERE user_id = ?").bind(userId),
      ...roles.map((r) => this.db.prepare("INSERT INTO user_roles (user_id, role) VALUES (?, ?)").bind(userId, r)),
    ];
    await this.db.batch(stmts);
  }
  async list() {
    const { results } = await this.db.prepare("SELECT * FROM users ORDER BY created_at DESC LIMIT 500").all<UserRow>();
    return withRoles(this.db, results);
  }
  async setName(userId: string, name: string) {
    await this.db.prepare("UPDATE users SET name = ? WHERE id = ?").bind(name, userId).run();
  }
  async setBlocked(userId: string, blocked: boolean) {
    await this.db.prepare("UPDATE users SET blocked_at = ? WHERE id = ?").bind(blocked ? new Date().toISOString() : null, userId).run();
  }
  async passwordHash(userId: string) {
    const row = await this.db.prepare("SELECT password_hash FROM users WHERE id = ?").bind(userId).first<{ password_hash: string | null }>();
    return row?.password_hash ?? null;
  }
  async setPassword(userId: string, hash: string) {
    await this.db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").bind(hash, userId).run();
  }
  async avatarKeys() {
    const { results } = await this.db
      .prepare("SELECT id, avatar_key FROM users WHERE avatar_key IS NOT NULL")
      .all<{ id: string; avatar_key: string }>();
    return new Map(results.map((r) => [r.id, r.avatar_key]));
  }
}

export class D1OtpRepository implements OtpRepository {
  constructor(private readonly db: D1Database, private readonly hasher: Hasher) {}
  async create(email: string, codeHash: string, expiresAt: string) {
    await this.db
      .prepare("INSERT INTO otp_codes (id, email, code_hash, expires_at) VALUES (?, ?, ?, ?)")
      .bind(this.hasher.id(), email, codeHash, expiresAt)
      .run();
  }
  async findActive(email: string, now: string) {
    const r = await this.db
      .prepare(
        "SELECT id, code_hash, attempts FROM otp_codes WHERE email = ? AND used_at IS NULL AND expires_at > ? ORDER BY created_at DESC LIMIT 1",
      )
      .bind(email, now)
      .first<{ id: string; code_hash: string; attempts: number }>();
    return r ? { id: r.id, codeHash: r.code_hash, attempts: r.attempts } : null;
  }
  async incrementAttempts(id: string) {
    await this.db.prepare("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?").bind(id).run();
  }
  async markUsed(id: string, now: string) {
    await this.db.prepare("UPDATE otp_codes SET used_at = ? WHERE id = ?").bind(now, id).run();
  }
}

export class D1SessionRepository implements SessionRepository {
  constructor(private readonly db: D1Database) {}
  async create(tokenHash: string, userId: string, expiresAt: string) {
    await this.db
      .prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)")
      .bind(tokenHash, userId, expiresAt)
      .run();
  }
  async findUser(tokenHash: string, now: string) {
    const row = await this.db
      .prepare(
        "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? AND u.blocked_at IS NULL",
      )
      .bind(tokenHash, now)
      .first<UserRow>();
    return row ? (await withRoles(this.db, [row]))[0] ?? null : null;
  }
  async extend(tokenHash: string, expiresAt: string) {
    await this.db.prepare("UPDATE sessions SET expires_at = ? WHERE token_hash = ?").bind(expiresAt, tokenHash).run();
  }
  async delete(tokenHash: string) {
    await this.db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
  }
  async deleteAll(userId: string) {
    await this.db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId).run();
  }
}

export class D1AuditLog implements AuditLog, AuditReader {
  constructor(private readonly db: D1Database, private readonly hasher: Hasher) {}
  async recent(limit: number) {
    const { results } = await this.db
      .prepare(
        `SELECT a.id, u.email AS actorEmail, a.action, a.entity, a.created_at AS createdAt
         FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id ORDER BY a.created_at DESC LIMIT ?`,
      )
      .bind(limit)
      .all<AuditEntry>();
    return results;
  }
  async record(e: { actorId: string | null; action: string; entity: string; entityId?: string; detail?: unknown }) {
    await this.db
      .prepare("INSERT INTO audit_log (id, actor_id, action, entity, entity_id, detail) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(this.hasher.id(), e.actorId, e.action, e.entity, e.entityId ?? null, e.detail ? JSON.stringify(e.detail) : null)
      .run();
  }
}

interface OppDbRow {
  id: string;
  kind: OpportunityRow["kind"];
  title: string;
  summary: string;
  requirements: string | null;
  institution_id: string | null;
  institution_name: string | null;
  city: string | null;
  cost_pen_per_month: number | null;
  opens_at: string | null;
  closes_at: string | null;
  source_url: string;
  verified_at: string;
  image_key: string | null;
}

const mapOpp = (r: OppDbRow): OpportunityRow => ({
  id: r.id,
  kind: r.kind,
  title: r.title,
  summary: r.summary,
  requirements: r.requirements,
  institutionId: r.institution_id,
  institutionName: r.institution_name,
  city: r.city,
  costPenPerMonth: r.cost_pen_per_month,
  opensAt: r.opens_at,
  closesAt: r.closes_at,
  sourceUrl: r.source_url,
  verifiedAt: r.verified_at,
  imageUrl: fileUrl(r.image_key),
});

const SELECT_OPP = `SELECT o.*, i.name AS institution_name
  FROM opportunities o LEFT JOIN institutions i ON i.id = o.institution_id`;

export class D1CatalogRepository implements CatalogRepository, CoverRepository {
  constructor(private readonly db: D1Database) {}

  async getImageKey(id: string) {
    const r = await this.db.prepare("SELECT image_key FROM opportunities WHERE id = ?").bind(id).first<{ image_key: string | null }>();
    return r ? r.image_key : undefined;
  }
  async setImageKey(id: string, key: string | null) {
    await this.db.prepare("UPDATE opportunities SET image_key = ? WHERE id = ?").bind(key, id).run();
  }

  async search(q: OpportunityQuery, now: Date) {
    const where: string[] = [];
    const args: unknown[] = [];
    if (q.kind) (where.push("o.kind = ?"), args.push(q.kind));
    if (q.q) {
      where.push("(o.title LIKE ? OR o.summary LIKE ?)");
      args.push(`%${q.q}%`, `%${q.q}%`);
    }
    if (q.city) (where.push("o.city = ?"), args.push(q.city));
    if (q.maxCost !== undefined) (where.push("(o.cost_pen_per_month IS NULL OR o.cost_pen_per_month <= ?)"), args.push(q.maxCost));
    const today = now.toISOString().slice(0, 10);
    if (!q.includeClosed) (where.push("(o.closes_at IS NULL OR o.closes_at >= ?)"), args.push(today));
    const sql = `${SELECT_OPP} ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY o.closes_at IS NULL, o.closes_at ASC LIMIT 200`;
    const { results } = await this.db.prepare(sql).bind(...args).all<OppDbRow>();
    let rows = results.map(mapOpp);
    if (q.closingInDays !== undefined) {
      rows = rows.filter((r) => r.closesAt !== null && daysUntil(r.closesAt, now) <= q.closingInDays!);
    }
    return rows;
  }
  async get(id: string) {
    const r = await this.db.prepare(`${SELECT_OPP} WHERE o.id = ?`).bind(id).first<OppDbRow>();
    return r ? mapOpp(r) : null;
  }
  async insert(r: OpportunityRow) {
    await this.db
      .prepare(
        `INSERT INTO opportunities (id, kind, title, summary, requirements, institution_id, city, cost_pen_per_month, opens_at, closes_at, source_url, verified_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      )
      .bind(r.id, r.kind, r.title, r.summary, r.requirements, r.institutionId, r.city, r.costPenPerMonth, r.opensAt, r.closesAt, r.sourceUrl, r.verifiedAt)
      .run();
  }
  async update(r: OpportunityRow) {
    await this.db
      .prepare(
        `UPDATE opportunities SET kind=?, title=?, summary=?, requirements=?, institution_id=?, city=?, cost_pen_per_month=?, opens_at=?, closes_at=?, source_url=?, verified_at=? WHERE id=?`,
      )
      .bind(r.kind, r.title, r.summary, r.requirements, r.institutionId, r.city, r.costPenPerMonth, r.opensAt, r.closesAt, r.sourceUrl, r.verifiedAt, r.id)
      .run();
  }
  async remove(id: string) {
    await this.db.prepare("DELETE FROM opportunities WHERE id = ?").bind(id).run();
  }
}
