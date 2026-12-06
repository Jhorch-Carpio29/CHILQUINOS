import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { zValidator } from "@hono/zod-validator";
import { accountInputSchema } from "@chaski/contracts";
import { MAX_AVATAR_BYTES } from "../../../domain/avatar";
import { DomainError, tooMany } from "../../../domain/errors";
import { currentUser, type Env } from "../context";

/** Cuenta propia y fotos de perfil. */
export const account = new Hono<Env>();

account.get("/me/account", async (c) => c.json(await c.get("s").accounts.get(currentUser(c).id)));
account.put("/me/account", zValidator("json", accountInputSchema), async (c) =>
  c.json(await c.get("s").accounts.update(currentUser(c).id, c.req.valid("json"))),
);

account.put(
  "/me/avatar",
  bodyLimit({
    maxSize: MAX_AVATAR_BYTES,
    onError: () => {
      throw new DomainError("FILE_TOO_BIG", "La foto no puede pasar de 2 MB", 400);
    },
  }),
  async (c) => {
    const user = currentUser(c);
    if (!(await c.get("s").limiter.hit(`avatar:${user.id}`, 10, 3600))) throw tooMany("Demasiadas fotos, espera un momento");
    return c.json(await c.get("s").accounts.setAvatar(user.id, new Uint8Array(await c.req.arrayBuffer())));
  },
);
account.delete("/me/avatar", async (c) => c.json(await c.get("s").accounts.removeAvatar(currentUser(c).id)));

account.get("/files/avatars/:userId/:file", async (c) => {
  const { userId, file } = c.req.param();
  const stored = await c.get("s").accounts.readAvatar(userId, file, c.get("user"));
  return new Response(stored.body as BodyInit, {
    headers: {
      "content-type": stored.contentType,
      // "private": ninguna caché compartida guarda fotos con acceso restringido.
      "cache-control": "private, max-age=3600",
      "x-content-type-options": "nosniff",
    },
  });
});
