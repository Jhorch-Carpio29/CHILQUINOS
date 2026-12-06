import { describe, expect, it } from "vitest";
import { CoverService } from "../src/application/use-cases/covers";
import { CatalogService, type CatalogRepository } from "../src/application/use-cases/catalog";
import type { Hasher } from "../src/application/ports";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);
let n = 0;
const hasher: Hasher = { sha256: async (v) => v, randomToken: () => "t", randomDigits: () => "1", id: () => `c${++n}` };
const audit = { record: async () => {} };

describe("afiches de convocatorias", () => {
  it("reemplaza el anterior, no sirve claves ajenas y lo borra al quitar", async () => {
    const keys = new Map<string, string | null>([["o1", null]]);
    const saved = new Set<string>();
    const svc = new CoverService(
      { getImageKey: async (id) => keys.get(id), setImageKey: async (id, k) => void keys.set(id, k) },
      {
        put: async (k) => void saved.add(k),
        get: async (k) => (saved.has(k) ? { body: PNG, contentType: "image/png" } : null),
        delete: async (k) => void saved.delete(k),
      },
      hasher,
      audit,
    );
    await expect(svc.set("a", "no-existe", PNG)).rejects.toMatchObject({ status: 404 });
    await svc.set("a", "o1", PNG);
    await svc.set("a", "o1", PNG);
    expect(saved.size).toBe(1);
    await expect(svc.read("o1", "otra.png")).rejects.toMatchObject({ status: 404 });
    await svc.remove("o1");
    expect(saved.size).toBe(0);
  });

  it("rechaza un cierre anterior a la apertura", async () => {
    const svc = new CatalogService({} as CatalogRepository, { now: () => new Date() }, hasher, audit);
    await expect(
      svc.create("a", {
        kind: "curso", title: "Curso", summary: "x", requirements: null, institutionId: null, city: null,
        costPenPerMonth: null, opensAt: "2026-12-14", closesAt: "2026-12-13", sourceUrl: "https://x.pe",
      }),
    ).rejects.toMatchObject({ code: "BAD_DATES" });
  });
});
