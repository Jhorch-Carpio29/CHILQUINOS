import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { institutionInputSchema, photoCaptionSchema, photoOrderSchema, photoPlaceSchema, sitePostInputSchema } from "@chaski/contracts";
import { z } from "zod";
import { DomainError } from "../../../domain/errors";
import { imageLimit, sendFile } from "../files";
import { currentUser, need, type Env } from "../context";

/** Instituciones, portada, cuentas y resumen del panel. */
export const panel = new Hono<Env>();

panel.get("/institutions", async (c) => c.json(await c.get("s").institutions.list()));
panel.post("/admin/institutions", need("catalog:write"), zValidator("json", institutionInputSchema), async (c) =>
  c.json(await c.get("s").institutions.create(currentUser(c).id, c.req.valid("json")), 201),
);
panel.put("/admin/institutions/:id", need("catalog:write"), zValidator("json", institutionInputSchema), async (c) =>
  c.json(await c.get("s").institutions.update(currentUser(c).id, c.req.param("id") ?? "", c.req.valid("json"))),
);
panel.delete("/admin/institutions/:id", need("catalog:write"), async (c) => {
  await c.get("s").institutions.remove(currentUser(c).id, c.req.param("id") ?? "");
  return c.body(null, 204);
});

panel.get("/admin/stats", need("users:manage"), async (c) => c.json(await c.get("s").stats.overview(new Date())));

/* ── Portada ── */
const place = (v: string | undefined) => photoPlaceSchema.catch("portada").parse(v);
panel.get("/site/photos", async (c) => c.json(await c.get("s").site.list(place(c.req.query("place")))));
panel.get("/files/site/:id/:file", async (c) => {
  const { id, file } = c.req.param();
  return sendFile(await c.get("s").site.read(id, file), "public, max-age=86400");
});
panel.post("/admin/site/photos", need("users:manage"), imageLimit, async (c) => {
  const bytes = new Uint8Array(await c.req.arrayBuffer());
  return c.json(await c.get("s").site.add(currentUser(c).id, bytes, c.req.query("caption") ?? null, place(c.req.query("place"))), 201);
});
panel.put("/admin/site/order", need("users:manage"), zValidator("json", photoOrderSchema), async (c) =>
  c.json(await c.get("s").site.reorder(c.req.valid("json").ids)),
);
panel.put("/admin/site/photos/:id", need("users:manage"), zValidator("json", photoCaptionSchema), async (c) =>
  c.json(await c.get("s").site.setCaption(currentUser(c).id, c.req.param("id") ?? "", c.req.valid("json").caption)),
);
panel.delete("/admin/site/photos/:id", need("users:manage"), async (c) => {
  await c.get("s").site.remove(currentUser(c).id, c.req.param("id") ?? "");
  return c.body(null, 204);
});

/* ── Comunicados y preguntas ── */
panel.get("/site/posts", async (c) => c.json(await c.get("s").content.visibleTo(c.get("user")?.roles ?? [])));
panel.get("/admin/site/posts", need("users:manage"), async (c) => c.json(await c.get("s").content.all()));
panel.post("/admin/site/posts", need("users:manage"), zValidator("json", sitePostInputSchema), async (c) =>
  c.json(await c.get("s").content.create(currentUser(c).id, c.req.valid("json")), 201),
);
panel.put("/admin/site/posts/:id", need("users:manage"), zValidator("json", sitePostInputSchema), async (c) =>
  c.json(await c.get("s").content.update(currentUser(c).id, c.req.param("id") ?? "", c.req.valid("json"))),
);
panel.delete("/admin/site/posts/:id", need("users:manage"), async (c) => {
  await c.get("s").content.remove(currentUser(c).id, c.req.param("id") ?? "");
  return c.body(null, 204);
});

/* ── Suspender cuentas ── */
panel.put("/admin/users/:id/blocked", need("users:manage"), zValidator("json", z.object({ blocked: z.boolean() })), async (c) => {
  const id = c.req.param("id") ?? "";
  const { blocked } = c.req.valid("json");
  if (id === currentUser(c).id) throw new DomainError("SELF_BLOCK", "No puedes suspender tu propia cuenta", 409);
  await c.get("s").auth.setBlocked(id, blocked);
  await c.get("s").audit.record({ actorId: currentUser(c).id, action: blocked ? "block" : "unblock", entity: "user", entityId: id });
  return c.json({ ok: true });
});
