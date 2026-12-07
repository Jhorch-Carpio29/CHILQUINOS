import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { documentInputSchema, documentReviewSchema, mentorFeaturedSchema, mentorInputSchema, mentorModerationSchema, profileInputSchema, reportInputSchema } from "@chaski/contracts";
import { z } from "zod";
import { DomainError, tooMany } from "../../../domain/errors";
import { currentUser, need, type Env } from "../context";
import { documentLimit, sendFile } from "../files";

/** Perfil, ruta, seguimiento, avisos, mentores y moderación. */
export const community = new Hono<Env>();
const p = (v: string | undefined) => v ?? "";

/* ── Mi perfil y ruta ── */
community.get("/me/profile", async (c) => c.json(await c.get("s").profiles.get(currentUser(c).id)));
community.put("/me/profile", zValidator("json", profileInputSchema), async (c) => {
  const user = currentUser(c);
  // Evita usar el correo de autorización para enviar spam.
  if (!(await c.get("s").limiter.hit(`profile:${user.id}`, 5, 3600))) throw tooMany("Demasiados cambios, espera un momento");
  return c.json(await c.get("s").profiles.save(user.id, user.email, c.req.valid("json")));
});
community.get("/me/route", async (c) => c.json(await c.get("s").profiles.route(currentUser(c).id)));
community.post("/guardian/consent", zValidator("json", z.object({ token: z.string().min(10).max(200) })), async (c) => {
  await c.get("s").profiles.confirmConsent(c.req.valid("json").token);
  return c.json({ ok: true });
});

/* ── Seguimiento y avisos ── */
community.get("/me/follows", async (c) => c.json(await c.get("s").follows.followed(currentUser(c).id)));
community.put("/me/follows/:id", async (c) => {
  await c.get("s").follows.follow(currentUser(c).id, p(c.req.param("id")));
  return c.json({ ok: true });
});
community.delete("/me/follows/:id", async (c) => {
  await c.get("s").follows.unfollow(currentUser(c).id, p(c.req.param("id")));
  return c.json({ ok: true });
});
community.get("/me/notifications", async (c) => c.json(await c.get("s").follows.notifications(currentUser(c).id)));
community.post("/me/notifications/:id/read", async (c) => {
  await c.get("s").follows.markRead(currentUser(c).id, p(c.req.param("id")));
  return c.json({ ok: true });
});

community.get("/me/preferences", async (c) => c.json(await c.get("s").follows.preferences(currentUser(c).id)));
community.put("/me/preferences", zValidator("json", z.object({ emailOptIn: z.boolean() })), async (c) =>
  c.json(await c.get("s").follows.savePreferences(currentUser(c).id, c.req.valid("json").emailOptIn)),
);
community.post("/admin/opportunities/:id/announce", need("catalog:write"), async (c) => {
  const s = c.get("s");
  const opportunity = await s.catalog.get(p(c.req.param("id")));
  if (opportunity.status === "cerrada") throw new DomainError("CLOSED", "La convocatoria ya cerró", 409);
  const result = await s.follows.announce(opportunity);
  await s.audit.record({ actorId: currentUser(c).id, action: "announce", entity: "opportunity", entityId: opportunity.id, detail: result });
  return c.json(result);
});

/* ── Mentores ── */
community.get("/mentors", async (c) => c.json(await c.get("s").mentors.list()));
community.get("/mentors/:id", async (c) => c.json(await c.get("s").mentors.get(p(c.req.param("id")), c.get("user"))));
community.post("/mentors/:id/contact", async (c) => {
  await c.get("s").mentors.contact(p(c.req.param("id")), currentUser(c));
  return c.json({ ok: true });
});
community.get("/me/mentor", async (c) => c.json(await c.get("s").mentors.mine(currentUser(c).id)));
community.put("/me/mentor", need("mentor:apply"), zValidator("json", mentorInputSchema), async (c) =>
  c.json(await c.get("s").mentors.saveMine(currentUser(c), c.req.valid("json"))),
);
community.put("/me/mentor/paused", zValidator("json", z.object({ paused: z.boolean() })), async (c) =>
  c.json(await c.get("s").mentors.setPaused(currentUser(c).id, c.req.valid("json").paused)),
);
/* ── Documentos del mentor ── */
community.post("/me/mentor/documents", need("mentor:apply"), documentLimit, async (c) => {
  const user = currentUser(c);
  if (!(await c.get("s").limiter.hit(`document:${user.id}`, 12, 3600))) throw tooMany("Demasiados archivos, espera un momento");
  const input = documentInputSchema.safeParse({ kind: c.req.query("kind"), title: c.req.query("title"), shared: c.req.query("shared") === "true" });
  if (!input.success) throw new DomainError("INVALID", "Indica el tipo y un nombre para el documento", 400);
  await c.get("s").documents.add(user.id, new Uint8Array(await c.req.arrayBuffer()), input.data);
  return c.json(await c.get("s").mentors.mine(user.id), 201);
});
community.put("/me/mentor/documents/:id", zValidator("json", z.object({ shared: z.boolean() })), async (c) => {
  const user = currentUser(c);
  await c.get("s").documents.setShared(user.id, p(c.req.param("id")), c.req.valid("json").shared);
  return c.json(await c.get("s").mentors.mine(user.id));
});
community.delete("/me/mentor/documents/:id", async (c) => {
  const user = currentUser(c);
  await c.get("s").documents.remove(user.id, p(c.req.param("id")));
  return c.json(await c.get("s").mentors.mine(user.id));
});
community.put("/admin/mentor-documents/:id", need("mentor:moderate"), zValidator("json", documentReviewSchema), async (c) => {
  await c.get("s").documents.review(currentUser(c).id, p(c.req.param("id")), c.req.valid("json"));
  return c.json({ ok: true });
});
// Nunca en cachés compartidas: son datos personales.
community.get("/files/mentor-docs/:id", async (c) =>
  sendFile(await c.get("s").documents.read(p(c.req.param("id")), c.get("user")), "private, no-store"),
);

community.post("/reports", need("report:create"), zValidator("json", reportInputSchema), async (c) => {
  const user = currentUser(c);
  if (!(await c.get("s").limiter.hit(`report:${user.id}`, 5, 3600))) throw tooMany("Demasiados reportes, espera un momento");
  const { mentorId, reason } = c.req.valid("json");
  await c.get("s").mentors.report(user.id, mentorId, reason);
  return c.json({ ok: true }, 201);
});

/* ── Moderación ── */
community.get("/admin/mentors", need("mentor:moderate"), async (c) => c.json(await c.get("s").mentors.moderationList()));
community.put("/admin/mentors/:id/status", need("mentor:moderate"), zValidator("json", mentorModerationSchema), async (c) => {
  const { status, note } = c.req.valid("json");
  await c.get("s").mentors.moderate(currentUser(c).id, p(c.req.param("id")), status, note);
  return c.json({ ok: true });
});
community.put("/admin/mentors/:id/featured", need("mentor:moderate"), zValidator("json", mentorFeaturedSchema), async (c) => {
  await c.get("s").mentors.setFeatured(currentUser(c).id, p(c.req.param("id")), c.req.valid("json").featured);
  return c.json({ ok: true });
});
community.post("/admin/reports/:id/close", need("report:review"), async (c) => {
  await c.get("s").mentors.closeReport(currentUser(c).id, p(c.req.param("id")));
  return c.json({ ok: true });
});
