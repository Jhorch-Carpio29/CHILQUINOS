import type { Institution, SitePost, Stats } from "@chaski/contracts";
import type { PostRepository } from "../application/use-cases/content";
import type { StatsReader } from "../application/ports";
import type { InstitutionRepository } from "../application/use-cases/institutions";
import type { SitePhotoRecord, SitePhotoRepository } from "../application/use-cases/site";

export class D1InstitutionRepository implements InstitutionRepository {
  constructor(private readonly db: D1Database) {}

  async list() {
    return (await this.db.prepare("SELECT * FROM institutions ORDER BY name LIMIT 300").all<Institution>()).results;
  }
  get(id: string) {
    return this.db.prepare("SELECT * FROM institutions WHERE id = ?").bind(id).first<Institution>();
  }
  async upsert(i: Institution) {
    await this.db
      .prepare(
        `INSERT INTO institutions (id, name, type, city, website, description) VALUES (?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET name=excluded.name, type=excluded.type, city=excluded.city,
           website=excluded.website, description=excluded.description`,
      )
      .bind(i.id, i.name, i.type, i.city, i.website, i.description)
      .run();
  }
  async remove(id: string) {
    await this.db.prepare("DELETE FROM institutions WHERE id = ?").bind(id).run();
  }
}

export class D1SitePhotoRepository implements SitePhotoRepository {
  constructor(private readonly db: D1Database) {}

  async list() {
    return (await this.db.prepare("SELECT id, image_key AS key, caption, place FROM site_photos ORDER BY position, created_at").all<SitePhotoRecord>()).results;
  }
  async add(p: SitePhotoRecord) {
    await this.db.prepare("INSERT INTO site_photos (id, image_key, caption, place, position) VALUES (?,?,?,?, (SELECT COALESCE(MAX(position),0)+1 FROM site_photos))").bind(p.id, p.key, p.caption, p.place).run();
  }
  async remove(id: string) {
    await this.db.prepare("DELETE FROM site_photos WHERE id = ?").bind(id).run();
  }
  async setCaption(id: string, caption: string | null) {
    await this.db.prepare("UPDATE site_photos SET caption = ? WHERE id = ?").bind(caption, id).run();
  }
  async reorder(ids: string[]) {
    if (!ids.length) return;
    await this.db.batch(ids.map((id, i) => this.db.prepare("UPDATE site_photos SET position = ? WHERE id = ?").bind(i + 1, id)));
  }
}

const day = (d: Date, offset: number) => new Date(d.getTime() + offset * 86_400_000).toISOString().slice(0, 10);

export class D1StatsReader implements StatsReader {
  constructor(private readonly db: D1Database) {}

  async overview(now: Date): Promise<Stats> {
    const today = day(now, 0);
    const totals = await this.db
      .prepare(
        `SELECT
          (SELECT COUNT(*) FROM users) AS users,
          (SELECT COUNT(*) FROM user_roles WHERE role = 'joven') AS students,
          (SELECT COUNT(*) FROM users WHERE substr(created_at,1,10) > ?1) AS newThisWeek,
          (SELECT COUNT(*) FROM opportunities WHERE closes_at IS NULL OR closes_at >= ?2) AS open,
          (SELECT COUNT(*) FROM opportunities WHERE closes_at >= ?2 AND closes_at <= ?3) AS closingSoon,
          (SELECT COUNT(*) FROM mentors WHERE status = 'aprobado') AS approved,
          (SELECT COUNT(*) FROM mentors WHERE status = 'pendiente') AS pending,
          (SELECT COUNT(*) FROM follows) AS follows,
          (SELECT COUNT(*) FROM notifications WHERE emailed_at IS NOT NULL) AS emailsSent,
          (SELECT COUNT(*) FROM reports WHERE status = 'abierto') AS openReports`,
      )
      .bind(day(now, -7), today, day(now, 10))
      .first<Record<string, number>>();
    const t = (key: string) => totals?.[key] ?? 0;

    const perDay = await this.db
      .prepare("SELECT substr(created_at,1,10) AS day, COUNT(*) AS count FROM users WHERE substr(created_at,1,10) > ? GROUP BY 1")
      .bind(day(now, -30))
      .all<{ day: string; count: number }>();
    const mostFollowed = await this.db
      .prepare(
        `SELECT o.id, o.title, COUNT(*) AS follows FROM follows f JOIN opportunities o ON o.id = f.opportunity_id
         GROUP BY o.id ORDER BY follows DESC LIMIT 5`,
      )
      .all<{ id: string; title: string; follows: number }>();

    const byKind = await this.db
      .prepare("SELECT kind, COUNT(*) AS count FROM opportunities WHERE closes_at IS NULL OR closes_at >= ? GROUP BY kind")
      .bind(today)
      .all<Stats["byKind"][number]>();
    const byRole = await this.db.prepare("SELECT role, COUNT(*) AS count FROM user_roles GROUP BY role").all<Stats["byRole"][number]>();
    const closing = await this.db
      .prepare("SELECT id, title, closes_at AS closesAt FROM opportunities WHERE closes_at >= ? ORDER BY closes_at LIMIT 5")
      .bind(today)
      .all<Stats["closingSoonList"][number]>();

    return {
      byKind: byKind.results,
      byRole: byRole.results,
      closingSoonList: closing.results,
      users: { total: t("users"), students: t("students"), newThisWeek: t("newThisWeek") },
      opportunities: { open: t("open"), closingSoon: t("closingSoon") },
      mentors: { approved: t("approved"), pending: t("pending") },
      follows: t("follows"),
      emailsSent: t("emailsSent"),
      openReports: t("openReports"),
      signups: Array.from({ length: 30 }, (_, i) => {
        const d = day(now, i - 29);
        return { day: d, count: perDay.results.find((r) => r.day === d)?.count ?? 0 };
      }),
      mostFollowed: mostFollowed.results,
    };
  }
}

type PostRow = Omit<SitePost, "active" | "createdAt"> & { active: number; created_at: string };
const toPost = ({ active, created_at, ...row }: PostRow): SitePost => ({ ...row, active: !!active, createdAt: created_at });

export class D1PostRepository implements PostRepository {
  constructor(private readonly db: D1Database) {}

  /** Comunicados del más nuevo al más antiguo; preguntas en el orden en que se crearon. */
  async list() {
    const { results } = await this.db.prepare("SELECT * FROM site_posts ORDER BY kind, CASE WHEN kind = 'aviso' THEN created_at END DESC, created_at LIMIT 100").all<PostRow>();
    return results.map(toPost);
  }
  async get(id: string) {
    const row = await this.db.prepare("SELECT * FROM site_posts WHERE id = ?").bind(id).first<PostRow>();
    return row ? toPost(row) : null;
  }
  async save(p: SitePost) {
    await this.db
      .prepare(
        `INSERT INTO site_posts (id, kind, title, body, audience, active, created_at) VALUES (?,?,?,?,?,?,?)
         ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, title=excluded.title, body=excluded.body,
           audience=excluded.audience, active=excluded.active`,
      )
      .bind(p.id, p.kind, p.title, p.body, p.audience, p.active ? 1 : 0, p.createdAt)
      .run();
  }
  async remove(id: string) {
    await this.db.prepare("DELETE FROM site_posts WHERE id = ?").bind(id).run();
  }
}
