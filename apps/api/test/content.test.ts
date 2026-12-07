import { describe, expect, it } from "vitest";
import type { SitePost, SitePostInput } from "@chaski/contracts";
import { ContentService, type PostRepository } from "../src/application/use-cases/content";

function setup() {
  const data = new Map<string, SitePost>();
  const repo: PostRepository = {
    list: async () => [...data.values()],
    get: async (id) => data.get(id) ?? null,
    save: async (p) => void data.set(p.id, p),
    remove: async (id) => void data.delete(id),
  };
  let n = 0;
  const hasher = { id: () => `p${++n}`, sha256: async (v: string) => v, token: () => "t", otp: () => "000000" };
  const actions: string[] = [];
  const service = new ContentService(repo, { now: () => new Date("2026-12-07T10:00:00Z") }, hasher as never, { record: async (e) => void actions.push(e.action) });
  return { service, actions };
}

const post = (over: Partial<SitePostInput> = {}): SitePostInput => ({ kind: "aviso", title: "Título", body: "Cuerpo", audience: "todos", active: true, ...over });

describe("comunicados", () => {
  it("cada persona ve solo lo publicado y dirigido a ella", async () => {
    const { service } = setup();
    await service.create("a", post({ title: "Para todos" }));
    await service.create("a", post({ title: "Estudiantes", audience: "estudiantes" }));
    await service.create("a", post({ title: "Mentores", audience: "mentores" }));
    await service.create("a", post({ title: "Borrador", active: false }));
    const titles = async (roles: Parameters<ContentService["visibleTo"]>[0]) => (await service.visibleTo(roles)).items.map((p) => p.title);
    expect(await titles([])).toEqual(["Para todos"]);
    expect(await titles(["joven"])).toEqual(["Para todos", "Estudiantes"]);
    expect(await titles(["mentor"])).toEqual(["Para todos", "Mentores"]);
    expect((await service.all()).items).toHaveLength(4);
  });

  it("editar conserva la fecha y deja registro", async () => {
    const { service, actions } = setup();
    const created = await service.create("a", post());
    const updated = await service.update("a", created.id, post({ title: "Nuevo" }));
    expect(updated.createdAt).toBe(created.createdAt);
    await service.remove("a", created.id);
    expect(actions).toEqual(["create", "update", "delete"]);
    await expect(service.update("a", "no-existe", post())).rejects.toThrow("no encontrada");
  });
});
