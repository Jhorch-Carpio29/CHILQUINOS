import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { courseInputSchema, galleryLinkSchema, materialInputSchema, orderSchema, photoCaptionSchema } from "@chaski/contracts";
import { z } from "zod";
import { DomainError, tooMany } from "../../../domain/errors";
import { currentUser, need, type Env } from "../context";
import { imageLimit, parseRange, sendFile, uploadLimit } from "../files";

export const academy = new Hono<Env>();
const p = (v: string | undefined) => v ?? "";
const body = async (req: Request) => new Uint8Array(await req.arrayBuffer());

/* ── Galería de Chilcas ── */
academy.get("/gallery", async (c) => c.json(await c.get("s").gallery.list()));
academy.get("/files/gallery/:id/:file", async (c) => {
  const { id, file } = c.req.param();
  return sendFile(await c.get("s").gallery.read(id, file, parseRange(c.req.header("range"))), "public, max-age=86400");
});
academy.post("/admin/gallery", need("users:manage"), uploadLimit, async (c) =>
  c.json(await c.get("s").gallery.addFile(currentUser(c).id, await body(c.req.raw), c.req.query("caption") ?? null), 201),
);
academy.post("/admin/gallery/links", need("users:manage"), zValidator("json", galleryLinkSchema), async (c) => {
  const { url, caption } = c.req.valid("json");
  return c.json(await c.get("s").gallery.addLink(currentUser(c).id, url, caption), 201);
});
academy.put("/admin/gallery-order", need("users:manage"), zValidator("json", orderSchema), async (c) =>
  c.json(await c.get("s").gallery.reorder(c.req.valid("json").ids)),
);
academy.put("/admin/gallery/:id", need("users:manage"), zValidator("json", photoCaptionSchema), async (c) =>
  c.json(await c.get("s").gallery.setCaption(currentUser(c).id, p(c.req.param("id")), c.req.valid("json").caption)),
);
academy.delete("/admin/gallery/:id", need("users:manage"), async (c) => {
  await c.get("s").gallery.remove(currentUser(c).id, p(c.req.param("id")));
  return c.body(null, 204);
});

/* ── Cursos: público y estudiantes ── */
academy.get("/library", async (c) => c.json(await c.get("s").courses.library()));
academy.get("/courses", async (c) => c.json(await c.get("s").courses.list()));
academy.get("/courses/:id", async (c) => c.json(await c.get("s").courses.get(p(c.req.param("id")), c.get("user"))));
academy.get("/files/courses/:id/:file", async (c) => {
  const { id, file } = c.req.param();
  return sendFile(await c.get("s").courses.cover(id, file), "public, max-age=86400");
});
academy.get("/files/materials/:id", async (c) => {
  const { stored, fileName, free } = await c.get("s").courses.materialFile(p(c.req.param("id")), c.get("user"), parseRange(c.req.header("range")));
  const inline = /^(application\/pdf|image\/|video\/)/.test(stored.contentType);
  return sendFile(stored, free ? "public, max-age=3600" : "private, no-store", inline ? undefined : fileName);
});
academy.post("/courses/:id/enroll", async (c) => {
  const user = currentUser(c);
  if (!(await c.get("s").limiter.hit(`enroll:${user.id}`, 30, 3600))) throw tooMany("Demasiadas inscripciones, espera un momento");
  return c.json(await c.get("s").courses.enroll(p(c.req.param("id")), user));
});
academy.delete("/courses/:id/enroll", async (c) => {
  await c.get("s").courses.leave(p(c.req.param("id")), currentUser(c));
  return c.body(null, 204);
});
academy.put("/materials/:id/done", zValidator("json", z.object({ done: z.boolean() })), async (c) => {
  await c.get("s").courses.setDone(p(c.req.param("id")), currentUser(c), c.req.valid("json").done);
  return c.json({ ok: true });
});
academy.get("/me/courses", async (c) => c.json(await c.get("s").courses.mine(currentUser(c).id)));

/* ── Cursos: administración ── */
const write = need("courses:write");
academy.get("/admin/courses", write, async (c) => c.json(await c.get("s").courses.adminList()));
academy.post("/admin/courses", write, zValidator("json", courseInputSchema), async (c) =>
  c.json(await c.get("s").courses.create(currentUser(c).id, c.req.valid("json")), 201),
);
academy.put("/admin/courses/:id", write, zValidator("json", courseInputSchema), async (c) =>
  c.json(await c.get("s").courses.update(currentUser(c).id, p(c.req.param("id")), c.req.valid("json"))),
);
academy.delete("/admin/courses/:id", write, async (c) => {
  await c.get("s").courses.remove(currentUser(c).id, p(c.req.param("id")));
  return c.body(null, 204);
});
academy.put("/admin/courses/:id/cover", write, imageLimit, async (c) => {
  await c.get("s").courses.setCover(currentUser(c).id, p(c.req.param("id")), await body(c.req.raw));
  return c.json({ ok: true });
});
academy.post("/admin/courses/:id/materials", write, zValidator("json", materialInputSchema), async (c) => {
  await c.get("s").courses.addLink(currentUser(c).id, p(c.req.param("id")), c.req.valid("json"));
  return c.json({ ok: true }, 201);
});
academy.post("/admin/courses/:id/files", write, uploadLimit, async (c) => {
  const q = c.req.query();
  const input = materialInputSchema.safeParse({ section: q.section ?? "", title: q.title, kind: q.kind, description: q.description ?? "", free: q.free === "true", url: "" });
  if (!input.success) throw new DomainError("INVALID", "Indica el tipo y un título para el material", 400);
  await c.get("s").courses.addFile(currentUser(c).id, p(c.req.param("id")), await body(c.req.raw), input.data, q.name ?? "");
  return c.json({ ok: true }, 201);
});
academy.put("/admin/materials/:id", write, zValidator("json", materialInputSchema), async (c) => {
  await c.get("s").courses.updateMaterial(currentUser(c).id, p(c.req.param("id")), c.req.valid("json"));
  return c.json({ ok: true });
});
academy.delete("/admin/materials/:id", write, async (c) => {
  await c.get("s").courses.removeMaterial(currentUser(c).id, p(c.req.param("id")));
  return c.body(null, 204);
});
academy.put("/admin/courses/:id/order", write, zValidator("json", orderSchema), async (c) => {
  await c.get("s").courses.reorder(p(c.req.param("id")), c.req.valid("json").ids);
  return c.json({ ok: true });
});
academy.get("/admin/courses/:id/enrollments", write, async (c) => c.json(await c.get("s").courses.enrollees(p(c.req.param("id")))));
academy.put("/admin/courses/:id/enrollments/:userId", write, async (c) => {
  await c.get("s").courses.activate(currentUser(c).id, p(c.req.param("id")), p(c.req.param("userId")));
  return c.json({ ok: true });
});
academy.delete("/admin/courses/:id/enrollments/:userId", write, async (c) => {
  await c.get("s").courses.removeEnrollee(currentUser(c).id, p(c.req.param("id")), p(c.req.param("userId")));
  return c.body(null, 204);
});
