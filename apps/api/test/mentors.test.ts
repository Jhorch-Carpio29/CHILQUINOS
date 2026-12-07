import { describe, expect, it } from "vitest";
import { EMPTY_MENTOR_DETAILS } from "@chaski/contracts";
import { MentorService, type MentorRecord, type MentorRepository } from "../src/application/use-cases/mentors";
import { SiteService, type SitePhotoRecord } from "../src/application/use-cases/site";
import type { ProfileRepository } from "../src/application/use-cases/profile";
import type { Hasher, UserRecord, UserRepository } from "../src/application/ports";

const clock = { now: () => new Date("2026-12-07T12:00:00Z") };
let n = 0;
const hasher: Hasher = { sha256: async (v) => v, randomToken: () => "t", randomDigits: () => "1", id: () => `p${++n}` };
const audit = { record: async () => {} };

const user = (id: string, roles: UserRecord["roles"]): UserRecord => ({ id, email: `${id}@x.pe`, name: null, roles, createdAt: "" });
const owner = user("owner", ["mentor"]);
const student = user("joven", ["joven"]);
const moderator = user("mod", ["moderador"]);

function setup(initial: Partial<MentorRecord> = {}, mailFails = false) {
  const m: MentorRecord = {
    id: "m1", userId: "owner", displayName: "Rosa", photoUrl: null, highSchool: null, graduationYear: null, situation: "egresado",
    career: "Enfermería", institution: "UNSCH", city: "Ayacucho", story: "", realCosts: null, helpsWith: [], schedule: null,
    languages: [], whatsappNumber: "+51999999999", status: "aprobado", featured: false, reviewNote: null, views: 0, contacts: 0, files: [], details: EMPTY_MENTOR_DETAILS, ...initial,
  };
  const contacts = new Set<string>();
  const mails: { to: string; html: string }[] = [];
  const repo = {
    get: async () => ({ ...m }),
    listByStatus: async () => [{ ...m }],
    setStatus: async (_id: string, status: MentorRecord["status"], note: string | null = null) => void Object.assign(m, { status, reviewNote: note }),
    setFeatured: async (_id: string, featured: boolean) => void (m.featured = featured),
    addView: async () => void m.views++,
    addContact: async (mentor: string, who: string, day: string) => void contacts.add(`${mentor}|${who}|${day}`),
  } as unknown as MentorRepository;
  const svc = new MentorService(
    repo,
    { get: async () => ({ birthYear: 2000, guardianConsentAt: null }) } as unknown as ProfileRepository,
    { findById: async () => owner } as unknown as UserRepository,
    clock,
    hasher,
    audit,
    { sendOtp: async () => {}, send: async (to, _s, html) => { if (mailFails) throw new Error("sin correo"); mails.push({ to, html }); } },
    "https://chaski.pe",
  );
  return { svc, m, contacts, mails };
}

describe("estadísticas del mentor", () => {
  it("cuenta visitas ajenas, no las propias ni las de moderación", async () => {
    const { svc, m } = setup();
    await svc.get("m1", null);
    await svc.get("m1", student);
    await svc.get("m1", owner);
    await svc.get("m1", moderator);
    expect(m.views).toBe(2);
  });

  it("registra un contacto por persona y día, solo si puede contactar", async () => {
    const { svc, contacts } = setup();
    await svc.contact("m1", student);
    await svc.contact("m1", student);
    expect(contacts.size).toBe(1);
    await expect(svc.contact("m1", user("otro", []))).rejects.toMatchObject({ status: 403 });
  });

  it("no publica los datos privados", async () => {
    const { svc } = setup({ reviewNote: "secreto", views: 7 });
    const text = JSON.stringify([await svc.list(), await svc.get("m1", student)]);
    for (const hidden of ["reviewNote", "views", "contacts", "999999999\",", "secreto"]) expect(text).not.toContain(hidden);
  });
});

describe("moderación de mentores", () => {
  it("pide cambios con observación, quita el destacado y avisa por correo sin permitir HTML", async () => {
    const { svc, m, mails } = setup({ featured: true });
    await svc.moderate("mod", "m1", "pendiente", "  Completa tu <historia>  ");
    expect(m).toMatchObject({ status: "pendiente", featured: false, reviewNote: "Completa tu <historia>" });
    expect(mails[0]!.to).toBe("owner@x.pe");
    expect(mails[0]!.html).not.toContain("<historia>");
    await svc.moderate("mod", "m1", "aprobado", "se ignora");
    expect(m.reviewNote).toBeNull();
  });

  it("guarda la decisión aunque falle el correo y solo destaca publicados", async () => {
    const { svc, m } = setup({ status: "pendiente" }, true);
    await expect(svc.setFeatured("mod", "m1", true)).rejects.toMatchObject({ status: 409 });
    await svc.moderate("mod", "m1", "aprobado");
    expect(m.status).toBe("aprobado");
    await svc.setFeatured("mod", "m1", true);
    expect(m.featured).toBe(true);
  });
});

describe("fotos por lugar", () => {
  it("separa portada e ingreso, cada una con su límite", async () => {
    const rows: SitePhotoRecord[] = [];
    const svc = new SiteService(
      { list: async () => rows, add: async (p) => void rows.push(p), remove: async () => {}, setCaption: async () => {}, reorder: async () => {} },
      { put: async () => {}, get: async () => null, delete: async () => {} },
      hasher,
      audit,
    );
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);
    for (let i = 0; i < 4; i++) await svc.add("a", png, null, "ingreso");
    await expect(svc.add("a", png, null, "ingreso")).rejects.toMatchObject({ code: "TOO_MANY_PHOTOS" });
    expect((await svc.list()).items).toHaveLength(0);
    expect((await svc.list("ingreso")).items).toHaveLength(4);
    await svc.add("a", png, null);
    expect((await svc.list("portada")).items).toHaveLength(1);
  });
});
