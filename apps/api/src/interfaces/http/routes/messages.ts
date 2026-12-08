import { Hono, type Context } from "hono";
import { zValidator } from "@hono/zod-validator";
import { answerSchema, closeConversationSchema, conversationReportSchema, messageSchema, questionSchema, type QuestionTarget } from "@chaski/contracts";
import { notFound, tooMany } from "../../../domain/errors";
import { currentUser, need, type Env } from "../context";

export const messages = new Hono<Env>();
const p = (v: string | undefined) => v ?? "";
const target = (v: string | undefined): QuestionTarget => {
  if (v !== "mentor" && v !== "curso") throw notFound("No encontrado");
  return v;
};
const limit = async (c: Context<Env>, key: string, max: number, seconds: number, message: string) => {
  if (!(await c.get("s").limiter.hit(`${key}:${currentUser(c).id}`, max, seconds))) throw tooMany(message);
};

/* ── Mensajes privados ── */
messages.get("/me/conversations", async (c) => c.json(await c.get("s").conversations.list(currentUser(c))));
messages.get("/me/inbox", async (c) => {
  const user = currentUser(c);
  const s = c.get("s");
  const [unread, pending] = await Promise.all([s.conversations.unread(user.id), s.questions.pending(user)]);
  return c.json({ unread, questions: pending.items.length });
});
messages.post("/mentors/:id/messages", zValidator("json", messageSchema), async (c) => {
  await limit(c, "msg", 30, 600, "Vas muy rápido. Espera unos minutos.");
  return c.json(await c.get("s").conversations.start(p(c.req.param("id")), currentUser(c), c.req.valid("json").body), 201);
});
messages.get("/conversations/:id", async (c) => c.json(await c.get("s").conversations.open(p(c.req.param("id")), currentUser(c))));
messages.post("/conversations/:id/messages", zValidator("json", messageSchema), async (c) => {
  await limit(c, "msg", 30, 600, "Vas muy rápido. Espera unos minutos.");
  return c.json(await c.get("s").conversations.send(p(c.req.param("id")), currentUser(c), c.req.valid("json").body), 201);
});
messages.put("/conversations/:id/closed", zValidator("json", closeConversationSchema), async (c) =>
  c.json(await c.get("s").conversations.setClosed(p(c.req.param("id")), currentUser(c), c.req.valid("json").closed)),
);
messages.post("/conversations/:id/report", zValidator("json", conversationReportSchema), async (c) => {
  await limit(c, "report-chat", 5, 3600, "Demasiados reportes, espera un momento");
  await c.get("s").conversations.report(p(c.req.param("id")), currentUser(c), c.req.valid("json").reason);
  return c.json({ ok: true }, 201);
});
messages.get("/admin/conversation-reports", need("mentor:moderate"), async (c) => c.json(await c.get("s").conversations.reports()));
messages.post("/admin/conversations/:id/resolve", need("mentor:moderate"), async (c) => {
  await c.get("s").conversations.resolve(currentUser(c).id, p(c.req.param("id")));
  return c.json({ ok: true });
});

/* ── Preguntas públicas ── */
messages.get("/me/pending-questions", async (c) => c.json(await c.get("s").questions.pending(currentUser(c))));
messages.get("/questions/:target/:id", async (c) =>
  c.json(await c.get("s").questions.list(target(c.req.param("target")), p(c.req.param("id")), c.get("user"))),
);
messages.post("/questions/:target/:id", zValidator("json", questionSchema), async (c) => {
  await limit(c, "ask", 6, 3600, "Ya preguntaste varias veces. Espera una hora.");
  return c.json(await c.get("s").questions.ask(target(c.req.param("target")), p(c.req.param("id")), currentUser(c), c.req.valid("json").body), 201);
});
messages.put("/questions/:id/answer", zValidator("json", answerSchema), async (c) => {
  await c.get("s").questions.answer(p(c.req.param("id")), currentUser(c), c.req.valid("json").answer);
  return c.json({ ok: true });
});
messages.delete("/questions/:id", async (c) => {
  await c.get("s").questions.remove(p(c.req.param("id")), currentUser(c));
  return c.body(null, 204);
});
