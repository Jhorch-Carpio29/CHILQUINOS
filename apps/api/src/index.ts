import type { Context } from "hono";
import { AccountService } from "./application/use-cases/account";
import { AuthService } from "./application/use-cases/auth";
import { CatalogService } from "./application/use-cases/catalog";
import { InstitutionService } from "./application/use-cases/institutions";
import { SiteService } from "./application/use-cases/site";
import { GalleryService } from "./application/use-cases/gallery";
import { CourseService } from "./application/use-cases/courses";
import { D1CourseRepository, D1GalleryRepository } from "./infrastructure/d1-academy";
import { ConversationService } from "./application/use-cases/conversations";
import { QuestionService } from "./application/use-cases/questions";
import { D1ConversationRepository, D1QuestionRepository } from "./infrastructure/d1-messages";
import { ContentService } from "./application/use-cases/content";
import { Turnstile } from "./infrastructure/turnstile";
import { pbkdf2Passwords } from "./infrastructure/password";
import { D1InstitutionRepository, D1PostRepository, D1SitePhotoRepository, D1StatsReader } from "./infrastructure/d1-panel";
import { CoverService } from "./application/use-cases/covers";
import { ChatService } from "./application/use-cases/chat";
import { FollowService, type NotifyMessage } from "./application/use-cases/follows";
import { MentorService } from "./application/use-cases/mentors";
import { ProfileService } from "./application/use-cases/profile";
import { MentorDocumentService } from "./application/use-cases/mentor-documents";
import { D1DocumentRepository, D1FollowRepository, D1MentorRepository, D1ProfileRepository } from "./infrastructure/d1-community";
import {
  D1AuditLog,
  D1CatalogRepository,
  D1OtpRepository,
  D1SessionRepository,
  D1UserRepository,
} from "./infrastructure/d1-repositories";
import { D1AccountRepository } from "./infrastructure/d1-account";
import { R2Storage } from "./infrastructure/r2-storage";
import { webHasher } from "./infrastructure/crypto";
import { ConsoleMailer, GmailWebhookMailer, ResendMailer } from "./infrastructure/mailer";
import { KvRateLimiter } from "./infrastructure/kv-rate-limiter";
import { WorkersAi } from "./infrastructure/workers-ai";
import { createApp, type Services } from "./interfaces/http/app";

export interface Bindings {
  DB: D1Database;
  KV: KVNamespace;
  AI: Ai;
  FILES?: R2Bucket;
  AI_GATEWAY?: string;
  NOTIFY: Queue<NotifyMessage>;
  APP_ORIGIN: string;
  MAIL_FROM: string;
  ENVIRONMENT: string;
  RESEND_API_KEY?: string;
  MAIL_WEBHOOK_URL?: string;
  MAIL_WEBHOOK_SECRET?: string;
  ADMIN_EMAILS?: string;
  TURNSTILE_SITEKEY?: string;
  TURNSTILE_SECRET?: string;
  TURNSTILE_HOSTNAMES?: string;
}

/** Raíz de composición: único lugar que conoce las implementaciones concretas. */
function compose(env: Bindings): Services {
  const clock = { now: () => new Date() };
  const users = new D1UserRepository(env.DB, webHasher);
  const audit = new D1AuditLog(env.DB, webHasher);
  const limiter = new KvRateLimiter(env.KV);
  const catalogRepo = new D1CatalogRepository(env.DB);
  // Prioridad: Gmail (llega a cualquiera sin dominio) → Resend → consola.
  const mailer =
    env.MAIL_WEBHOOK_URL && env.MAIL_WEBHOOK_SECRET
      ? new GmailWebhookMailer(env.MAIL_WEBHOOK_URL, env.MAIL_WEBHOOK_SECRET)
      : env.RESEND_API_KEY
        ? new ResendMailer(env.RESEND_API_KEY, env.MAIL_FROM)
        : new ConsoleMailer();

  const catalog = new CatalogService(catalogRepo, clock, webHasher, audit);
  const profileRepo = new D1ProfileRepository(env.DB);
  const files = env.FILES ? new R2Storage(env.FILES) : null;

  return {
    users,
    audit,
    limiter,
    secureCookies: env.ENVIRONMENT === "production",
    auth: new AuthService({
      users,
      otps: new D1OtpRepository(env.DB, webHasher),
      sessions: new D1SessionRepository(env.DB),
      mailer,
      clock,
      hasher: webHasher,
      limiter,
      credentials: users,
      passwords: pbkdf2Passwords,
      adminEmails: (env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
    }),
    catalog,
    accounts: new AccountService(new D1AccountRepository(env.DB), files, webHasher),
    covers: new CoverService(catalogRepo, files, webHasher, audit),
    activity: audit,
    institutions: new InstitutionService(new D1InstitutionRepository(env.DB), webHasher, audit),
    stats: new D1StatsReader(env.DB),
    site: new SiteService(new D1SitePhotoRepository(env.DB), files, webHasher, audit),
    gallery: new GalleryService(new D1GalleryRepository(env.DB), files, clock, webHasher, audit),
    courses: new CourseService(new D1CourseRepository(env.DB), profileRepo, users, files, clock, webHasher, audit, mailer, env.APP_ORIGIN),
    conversations: new ConversationService(new D1ConversationRepository(env.DB), new D1MentorRepository(env.DB), profileRepo, users, clock, webHasher, audit, mailer, env.APP_ORIGIN),
    questions: new QuestionService(new D1QuestionRepository(env.DB), new D1MentorRepository(env.DB), new D1CourseRepository(env.DB), users, clock, webHasher, mailer, env.APP_ORIGIN),
    content: new ContentService(new D1PostRepository(env.DB), clock, webHasher, audit),
    bots: new Turnstile(
      env.TURNSTILE_SECRET,
      (env.TURNSTILE_HOSTNAMES ?? "").split(",").map((h) => h.trim()).filter(Boolean),
      env.ENVIRONMENT === "production",
    ),
    turnstileSiteKey: env.TURNSTILE_SITEKEY ?? null,
    profiles: new ProfileService(profileRepo, catalog, mailer, clock, webHasher, env.APP_ORIGIN),
    follows: new FollowService(new D1FollowRepository(env.DB), env.NOTIFY, mailer, clock, webHasher, env.APP_ORIGIN),
    mentors: new MentorService(new D1MentorRepository(env.DB), profileRepo, users, clock, webHasher, audit, mailer, env.APP_ORIGIN),
    documents: new MentorDocumentService(new D1DocumentRepository(env.DB), new D1MentorRepository(env.DB), profileRepo, files, clock, webHasher, audit),
    chat: new ChatService(catalogRepo, new WorkersAi(env.AI, env.AI_GATEWAY), clock),
  };
}

const app = createApp((c: Context) => compose(c.env as Bindings));

export default {
  fetch: app.fetch,

  /** Cron diario: crea los avisos de 30, 7 y 1 día y encola los correos. */
  async scheduled(_event, env) {
    const created = await compose(env).follows.generateDueNotifications();
    console.log(`Avisos creados: ${created}`);
  },

  /** Consumidor de la cola de correos, con reintento si el proveedor falla. */
  async queue(batch, env) {
    const { follows } = compose(env);
    for (const message of batch.messages) {
      try {
        await follows.deliver(message.body);
        message.ack();
      } catch (error) {
        console.error(error);
        // Primer reintento rápido; luego esperas largas por si se agotó la cuota diaria.
        message.retry({ delaySeconds: message.attempts < 2 ? 300 : 21_600 });
      }
    }
  },
} satisfies ExportedHandler<Bindings, NotifyMessage>;
