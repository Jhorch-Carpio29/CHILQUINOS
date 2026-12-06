import type { Context } from "hono";
import { AuthService } from "./application/use-cases/auth";
import { CatalogService } from "./application/use-cases/catalog";
import { ChatService } from "./application/use-cases/chat";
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
    catalog: new CatalogService(catalogRepo, clock, webHasher, audit),
    chat: new ChatService(catalogRepo, new WorkersAi(env.AI), clock),
  };
}

const app = createApp((c: Context) => compose(c.env as Bindings));

export default {
  fetch: app.fetch,
  // Fase 3: aquí irá el Cron de avisos (30/7/1 días).
  async scheduled() {},
} satisfies ExportedHandler<Bindings>;
