import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { institutionInputSchema } from "@chaski/contracts";
import { currentUser, need, type Env } from "../context";

/** Instituciones y resumen del panel. */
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
