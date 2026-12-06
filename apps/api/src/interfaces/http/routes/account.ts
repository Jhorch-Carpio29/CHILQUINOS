import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { accountInputSchema } from "@chaski/contracts";
import { tooMany } from "../../../domain/errors";
import { currentUser, need, type Env } from "../context";
import { imageLimit, sendFile } from "../files";

/** Cuenta propia, imágenes y actividad. */
export const account = new Hono<Env>();

account.get("/me/account", async (c) => c.json(await c.get("s").accounts.get(currentUser(c).id)));
account.put("/me/account", zValidator("json", accountInputSchema), async (c) =>
  c.json(await c.get("s").accounts.update(currentUser(c).id, c.req.valid("json"))),
);

account.put("/me/avatar", imageLimit, async (c) => {
  const user = currentUser(c);
  if (!(await c.get("s").limiter.hit(`avatar:${user.id}`, 10, 3600))) throw tooMany("Demasiadas fotos, espera un momento");
  return c.json(await c.get("s").accounts.setAvatar(user.id, new Uint8Array(await c.req.arrayBuffer())));
});
account.delete("/me/avatar", async (c) => c.json(await c.get("s").accounts.removeAvatar(currentUser(c).id)));

// "private": ninguna caché compartida guarda fotos con acceso restringido.
account.get("/files/avatars/:userId/:file", async (c) => {
  const { userId, file } = c.req.param();
  return sendFile(await c.get("s").accounts.readAvatar(userId, file, c.get("user")), "private, max-age=3600");
});

/* ── Afiches de convocatorias ── */
account.get("/files/covers/:id/:file", async (c) => {
  const { id, file } = c.req.param();
  return sendFile(await c.get("s").covers.read(id, file), "public, max-age=86400");
});
account.put("/admin/opportunities/:id/image", need("catalog:write"), imageLimit, async (c) => {
  const id = c.req.param("id") ?? "";
  await c.get("s").covers.set(currentUser(c).id, id, new Uint8Array(await c.req.arrayBuffer()));
  return c.json(await c.get("s").catalog.get(id));
});
account.delete("/admin/opportunities/:id/image", need("catalog:write"), async (c) => {
  const id = c.req.param("id") ?? "";
  await c.get("s").covers.remove(id);
  return c.json(await c.get("s").catalog.get(id));
});

/* ── Actividad ── */
account.get("/admin/activity", need("audit:read"), async (c) => c.json({ items: await c.get("s").activity.recent(100) }));
