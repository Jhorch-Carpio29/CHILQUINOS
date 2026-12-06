import type { Context } from "hono";
import { AuthService } from "./application/use-cases/auth";
import { CatalogService } from "./application/use-cases/catalog";
import { ChatService } from "./application/use-cases/chat";
import { FollowService, type NotifyMessage } from "./application/use-cases/follows";
import { MentorService } from "./application/use-cases/mentors";
import { ProfileService } from "./application/use-cases/profile";
import { D1FollowRepository, D1MentorRepository, D1ProfileRepository } from "./infrastructure/d1-community";
import {
  D1AuditLog,
  D1CatalogRepository,
  D1OtpRepository,
  D1SessionRepository,
  D1UserRepository,
} from "./infrastructure/d1-repositories";
import { webHasher } from "./infrastructure/crypto";
import { ConsoleMailer, ResendMailer } from "./infrastructure/mailer";
import { KvRateLimiter } from "./infrastructure/kv-rate-limiter";
import { WorkersAi } from "./infrastructure/workers-ai";
import { createApp, type Services } from "./interfaces/http/app";

export interface Bindings {
  DB: D1Database;
  KV: KVNamespace;
  AI: Ai;
  NOTIFY: Queue<NotifyMessage>;
  APP_ORIGIN: string;
  MAIL_FROM: string;
  ENVIRONMENT: string;
  RESEND_API_KEY?: string;
  ADMIN_EMAILS?: string;
}

/** Raíz de composición: único lugar que conoce las implementaciones concretas. */
function compose(env: Bindings): Services {
  const clock = { now: () => new Date() };
  const users = new D1UserRepository(env.DB, webHasher);
  const audit = new D1AuditLog(env.DB, webHasher);
  const limiter = new KvRateLimiter(env.KV);
  const catalogRepo = new D1CatalogRepository(env.DB);
  const mailer = env.RESEND_API_KEY ? new ResendMailer(env.RESEND_API_KEY, env.MAIL_FROM) : new ConsoleMailer();

  const catalog = new CatalogService(catalogRepo, clock, webHasher, audit);
  const profileRepo = new D1ProfileRepository(env.DB);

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
      adminEmails: (env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
    }),
    catalog,
    profiles: new ProfileService(profileRepo, catalog, mailer, clock, webHasher, env.APP_ORIGIN),
    follows: new FollowService(new D1FollowRepository(env.DB), env.NOTIFY, mailer, clock, webHasher, env.APP_ORIGIN),
    mentors: new MentorService(new D1MentorRepository(env.DB), profileRepo, users, clock, webHasher, audit),
    chat: new ChatService(catalogRepo, new WorkersAi(env.AI), clock),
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
        message.retry({ delaySeconds: 300 });
      }
    }
  },
} satisfies ExportedHandler<Bindings, NotifyMessage>;
