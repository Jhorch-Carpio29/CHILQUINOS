import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { zValidator } from "@hono/zod-validator";
import {
  chatRequestSchema,
  loginSchema,
  registerSchema,
  opportunityInputSchema,
  opportunityQuerySchema,
  requestOtpSchema,
  roleSchema,
  verifyOtpSchema,
} from "@chaski/contracts";
import { z } from "zod";
import { SESSION_TTL_DAYS } from "../../application/use-cases/auth";
import { checkRoleChange } from "../../domain/permissions";
import { DomainError, tooMany } from "../../domain/errors";
import { need, type Env, type Services } from "./context";
import { account } from "./routes/account";
import { community } from "./routes/community";
import { panel } from "./routes/panel";
import { academy } from "./routes/academy";
import { messages } from "./routes/messages";
import { avatarUrl } from "../../domain/avatar";

export type { Services } from "./context";

const COOKIE = "chaski_session";

function rememberSession(c: Context<Env>, token: string) {
  setCookie(c, COOKIE, token, {
    httpOnly: true,
    secure: c.get("s").secureCookies,
    sameSite: "Lax",
    path: "/",
    maxAge: SESSION_TTL_DAYS * 86_400,
  });
}

export function createApp(build: (c: Context) => Services) {
  const app = new Hono<Env>();

  app.use("*", async (c, next) => {
    const s = build(c);
    c.set("s", s);
    c.set("user", await s.auth.authenticate(getCookie(c, COOKIE)));
    await next();
  });

  app.onError((err, c) => {
    if (err instanceof DomainError) {
      return c.json({ error: { code: err.code, message: err.message } }, err.status);
    }
    console.error(err);
    return c.json({ error: { code: "INTERNAL", message: "Error interno" } }, 500);
  });

  const v1 = new Hono<Env>();

  /** Configuración pública que necesita la pantalla de ingreso. */
  v1.get("/auth/config", (c) => c.json({ turnstileSiteKey: c.get("s").turnstileSiteKey }));
  const human = (c: Context<Env>, action: "login" | "codigo") =>
    c.get("s").bots.verify(c.req.header("cf-turnstile-response"), action, c.req.header("cf-connecting-ip"));

  v1.get("/health", (c) => c.json({ ok: true, service: "chaski-api" }));

  /* ── Auth ── */
  v1.post("/auth/request-otp", zValidator("json", requestOtpSchema), async (c) => {
    // Límite por origen: evita que alguien agote la cuota diaria de correos probando muchas direcciones.
    // Es amplio porque en un colegio muchas personas comparten la misma IP.
    const ip = c.req.header("cf-connecting-ip") ?? "local";
    await human(c, "codigo");
    if (!(await c.get("s").limiter.hit(`otp-ip:${ip}`, 30, 3600))) throw tooMany("Demasiados códigos pedidos desde esta red");
    await c.get("s").auth.requestOtp(c.req.valid("json").email);
    return c.json({ ok: true });
  });
  v1.post("/auth/verify-otp", zValidator("json", verifyOtpSchema), async (c) => {
    const { email, code } = c.req.valid("json");
    const { token, user } = await c.get("s").auth.verifyOtp(email, code);
    rememberSession(c, token);
    return c.json({ user });
  });
  v1.post("/auth/register", zValidator("json", registerSchema), async (c) => {
    const { token, user } = await c.get("s").auth.register(c.req.valid("json"));
    rememberSession(c, token);
    return c.json({ user });
  });
  v1.post("/auth/login", zValidator("json", loginSchema), async (c) => {
    const ip = c.req.header("cf-connecting-ip") ?? "local";
    await human(c, "login");
    if (!(await c.get("s").limiter.hit(`login-ip:${ip}`, 60, 3600))) throw tooMany("Demasiados intentos desde esta red");
    const { email, password } = c.req.valid("json");
    const { token, user } = await c.get("s").auth.login(email, password);
    rememberSession(c, token);
    return c.json({ user });
  });
  v1.get("/auth/session", async (c) => {
    const user = c.get("user");
    const token = getCookie(c, COOKIE);
    if (user && token) {
      await c.get("s").auth.renew(token);
      rememberSession(c, token);
    }
    return c.json({ user });
  });
  v1.post("/auth/logout", async (c) => {
    await c.get("s").auth.logout(getCookie(c, COOKIE));
    deleteCookie(c, COOKIE, { path: "/" });
    return c.json({ ok: true });
  });

  /* ── Catálogo público ── */
  v1.get("/opportunities", zValidator("query", opportunityQuerySchema), async (c) =>
    c.json(await c.get("s").catalog.list(c.req.valid("query"))),
  );
  v1.get("/opportunities/:id", async (c) => c.json(await c.get("s").catalog.get(c.req.param("id") ?? "")));

  /* ── Catálogo: gestión ── */
  v1.post("/admin/opportunities", need("catalog:write"), zValidator("json", opportunityInputSchema), async (c) =>
    c.json(await c.get("s").catalog.create(c.get("user")!.id, c.req.valid("json")), 201),
  );
  v1.put("/admin/opportunities/:id", need("catalog:write"), zValidator("json", opportunityInputSchema), async (c) =>
    c.json(await c.get("s").catalog.update(c.get("user")!.id, c.req.param("id") ?? "", c.req.valid("json"))),
  );
  v1.delete("/admin/opportunities/:id", need("catalog:write"), async (c) => {
    await c.get("s").covers.remove(c.req.param("id") ?? "");
    await c.get("s").catalog.remove(c.get("user")!.id, c.req.param("id") ?? "");
    return c.body(null, 204);
  });

  /* ── Usuarios y roles (solo admin) ── */
  v1.get("/admin/users", need("users:manage"), async (c) => {
    const { users } = c.get("s");
    const [list, keys] = await Promise.all([users.list(), users.avatarKeys()]);
    return c.json({ items: list.map((u) => ({ ...u, avatarUrl: avatarUrl(keys.get(u.id) ?? null) })) });
  });
  v1.put(
    "/admin/users/:id/roles",
    need("users:manage"),
    zValidator("json", z.object({ roles: z.array(roleSchema) })),
    async (c) => {
      const s = c.get("s");
      const id = c.req.param("id") ?? "";
      const { roles } = c.req.valid("json");
      const target = (await s.users.list()).find((u) => u.id === id);
      if (!target) throw new DomainError("NOT_FOUND", "Persona no encontrada", 404);
      const next = [...new Set(roles)];
      checkRoleChange(target.roles, next);
      await s.users.setRoles(id, next);
      await s.audit.record({ actorId: c.get("user")!.id, action: "set-roles", entity: "user", entityId: id, detail: roles });
      return c.json({ ok: true });
    },
  );

  /* ── Chat ── */
  v1.post("/chat", zValidator("json", chatRequestSchema), async (c) => {
    const s = c.get("s");
    const user = c.get("user");
    const key = user ? `chat:u:${user.id}` : `chat:ip:${c.req.header("cf-connecting-ip") ?? "anon"}`;
    if (!(await s.limiter.hit(key, user ? 30 : 8, 3600))) throw tooMany("Llegaste al límite de preguntas por hora");
    return c.json(await s.chat.ask(c.req.valid("json").message));
  });

  v1.route("/", community);
  v1.route("/", account);
  v1.route("/", panel);
  v1.route("/", academy);
  v1.route("/", messages);
  app.route("/v1", v1);
  app.notFound((c) => c.json({ error: { code: "NOT_FOUND", message: "Ruta no encontrada" } }, 404));
  return app;
}
