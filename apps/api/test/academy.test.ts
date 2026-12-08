import { describe, expect, it } from "vitest";
import type { CourseInput, EnrollmentStatus } from "@chaski/contracts";
import { CourseService, type CourseRecord, type CourseRepository, type MaterialRecord } from "../src/application/use-cases/courses";
import type { ProfileRepository } from "../src/application/use-cases/profile";
import type { Hasher, UserRecord } from "../src/application/ports";
import { readGalleryFile, readMaterialFile, youtubeId } from "../src/domain/media";
import { parseRange } from "../src/interfaces/http/files";

const PDF = new TextEncoder().encode("%PDF-1.7 x");
const ZIP = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0, 0]);
const user = (id: string, roles: UserRecord["roles"]): UserRecord => ({ id, email: `${id}@x.pe`, name: null, roles, createdAt: "" });
const admin = user("admin", ["admin"]);
const adult = user("adulta", ["joven"]);
const minor = user("menor", ["joven"]);

const input: CourseInput = {
  kind: "curso", title: "Razonamiento matemático", summary: "", description: "", category: "", level: "", modality: "virtual", schedule: "",
  startsOn: null, price: "", instructor: "", whatsappNumber: "+51999999999", learnings: [], published: true, featured: false, liveUrl: "",
};

function setup() {
  let n = 0;
  const hasher: Hasher = { sha256: async (v) => v, randomToken: () => "t", randomDigits: () => "1", id: () => `id${++n}` };
  const courses = new Map<string, CourseRecord>();
  const materials: MaterialRecord[] = [];
  const enrolled = new Map<string, EnrollmentStatus>();
  const mails: string[] = [];
  const stored = new Set<string>();
  const row = (c: CourseRecord) => ({ ...c, materials: materials.filter((m) => m.courseId === c.id).length, active: 0, pending: 0 });
  const repo = {
    list: async () => [...courses.values()].map(row),
    get: async (id: string) => (courses.has(id) ? row(courses.get(id)!) : null),
    save: async (c: CourseRecord) => void courses.set(c.id, c),
    remove: async (id: string) => void courses.delete(id),
    materials: async (id: string) => materials.filter((m) => m.courseId === id),
    material: async (id: string) => materials.find((m) => m.id === id) ?? null,
    addMaterial: async (m: MaterialRecord) => void materials.push(m),
    addOpen: async () => {},
    enrollment: async (c: string, u: string) => enrolled.get(`${c}/${u}`) ?? null,
    enroll: async (c: string, u: string, s: EnrollmentStatus) => void enrolled.set(`${c}/${u}`, s),
    done: async () => [],
  } as unknown as CourseRepository;
  const profiles = { get: async (id: string) => ({ birthYear: id === "menor" ? 2011 : 2000, guardianConsentAt: null }) } as unknown as ProfileRepository;
  const service = new CourseService(
    repo, profiles, { findById: async (id) => user(id, ["joven"]) },
    { put: async (k) => void stored.add(k), get: async (k) => (stored.has(k) ? { body: PDF, contentType: "application/pdf" } : null), delete: async (k) => void stored.delete(k) },
    { now: () => new Date("2026-12-07T12:00:00Z") }, hasher, { record: async () => {} },
    { sendOtp: async () => {}, send: async (to) => void mails.push(to) }, "https://x",
  );
  const material = { section: "", title: "Guía", kind: "libro" as const, description: "", free: false, url: "" };
  return { service, materials, stored, mails, material };
}

describe("cursos", () => {
  it("el material se abre solo con inscripción activa, salvo la muestra libre", async () => {
    const { service, materials, material } = setup();
    const { id } = await service.create("admin", input);
    await service.addFile("admin", id, PDF, material, "guia.pdf");
    await service.addFile("admin", id, PDF, { ...material, free: true }, "muestra.pdf");
    const [locked, sample] = materials;

    expect((await service.get(id, null)).items.map((m) => !!m.url)).toEqual([false, true]);
    await expect(service.materialFile(locked!.id, null)).rejects.toMatchObject({ status: 404 });
    await expect(service.materialFile(locked!.id, adult)).rejects.toMatchObject({ status: 404 });
    await expect(service.materialFile(sample!.id, null)).resolves.toBeTruthy();

    expect((await service.enroll(id, adult)).enrollment).toBe("activa");
    await expect(service.materialFile(locked!.id, adult)).resolves.toBeTruthy();
  });

  it("lo pagado queda pendiente hasta que administración lo activa y avisa por correo", async () => {
    const { service, materials, material, mails } = setup();
    const { id } = await service.create("admin", { ...input, price: "S/ 50" });
    await service.addFile("admin", id, PDF, material, "guia.pdf");
    expect((await service.enroll(id, adult)).enrollment).toBe("pendiente");
    await expect(service.materialFile(materials[0]!.id, adult)).rejects.toMatchObject({ status: 404 });
    await service.activate("admin", id, adult.id);
    await expect(service.materialFile(materials[0]!.id, adult)).resolves.toBeTruthy();
    expect(mails).toEqual(["adulta@x.pe"]);
  });

  it("un borrador solo lo ve administración y un servicio no admite inscripción", async () => {
    const { service } = setup();
    const draft = await service.create("admin", { ...input, published: false });
    expect((await service.list()).total).toBe(0);
    await expect(service.get(draft.id, adult)).rejects.toMatchObject({ status: 404 });
    await expect(service.get(draft.id, admin)).resolves.toBeTruthy();
    const offer = await service.create("admin", { ...input, kind: "servicio" });
    await expect(service.enroll(offer.id, adult)).rejects.toMatchObject({ code: "NOT_ENROLLABLE" });
  });

  it("el WhatsApp no se muestra a visitantes ni a menores sin autorización", async () => {
    const { service } = setup();
    const { id } = await service.create("admin", input);
    expect((await service.get(id, null)).whatsappUrl).toBeNull();
    expect((await service.get(id, minor)).whatsappUrl).toBeNull();
    expect((await service.get(id, adult)).whatsappUrl).toContain("wa.me/51999999999");
    expect(JSON.stringify(await service.list())).not.toContain("999999999");
  });
});

describe("archivos y videos", () => {
  it("decide el tipo por el contenido y rechaza HTML disfrazado", () => {
    expect(readMaterialFile(PDF, "a.exe").ext).toBe("pdf");
    expect(readMaterialFile(ZIP, "clase.pptx")).toMatchObject({ ext: "pptx", inline: false });
    expect(() => readMaterialFile(ZIP, "algo.exe")).toThrow();
    expect(() => readMaterialFile(new TextEncoder().encode("<html>"), "a.pdf")).toThrow();
    expect(() => readGalleryFile(PDF)).toThrow();
  });

  it("reconoce enlaces de YouTube y rechaza otros", () => {
    for (const link of ["https://youtu.be/dQw4w9WgXcQ", "https://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://youtube.com/shorts/dQw4w9WgXcQ"]) {
      expect(youtubeId(link)).toBe("dQw4w9WgXcQ");
    }
    expect(youtubeId("https://evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
  });

  it("entiende los pedidos por partes de los videos", () => {
    expect(parseRange("bytes=0-1")).toEqual({ offset: 0, length: 2 });
    expect(parseRange("bytes=100-")).toEqual({ offset: 100 });
    expect(parseRange("bytes=-50")).toEqual({ suffix: 50 });
    expect(parseRange("bytes=5-1")).toBeUndefined();
    expect(parseRange(undefined)).toBeUndefined();
  });
});
