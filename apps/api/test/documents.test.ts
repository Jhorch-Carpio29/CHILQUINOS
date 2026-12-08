import { describe, expect, it } from "vitest";
import { EMPTY_MENTOR_DETAILS, type MentorDocument } from "@chaski/contracts";
import { documentUrl, MentorDocumentService, type DocumentRecord } from "../src/application/use-cases/mentor-documents";
import { MentorService, type MentorRecord, type MentorRepository } from "../src/application/use-cases/mentors";
import type { ProfileRepository } from "../src/application/use-cases/profile";
import type { Hasher, UserRecord } from "../src/application/ports";

const clock = { now: () => new Date("2026-12-07T12:00:00Z") };
const audit = { record: async () => {} };
const PDF = new TextEncoder().encode("%PDF-1.7 prueba");
const user = (id: string, roles: UserRecord["roles"]): UserRecord => ({ id, email: `${id}@x.pe`, name: null, roles, createdAt: "" });
const owner = user("owner", ["mentor"]);
const adult = user("adulta", ["joven"]);
const minor = user("menor", ["joven"]);
const moderator = user("mod", ["moderador"]);

function setup() {
  let n = 0;
  const hasher: Hasher = { sha256: async (v) => v, randomToken: () => "t", randomDigits: () => "1", id: () => `d${++n}` };
  const docs: DocumentRecord[] = [];
  const stored = new Set<string>();
  const view = ({ key: _k, mentorId: _m, ...d }: DocumentRecord): MentorDocument => ({ ...d, url: documentUrl(d.id) });
  const record = (): MentorRecord => ({
    id: "m1", userId: "owner", displayName: "Rosa", photoUrl: null, highSchool: null, graduationYear: null, situation: "estudiando",
    career: "Enfermería", institution: "UNSCH", city: "Ayacucho", story: "", realCosts: null, helpsWith: [], schedule: null, languages: [],
    whatsappNumber: "+51999999999", status: "aprobado", featured: false, reviewNote: null, views: 0, contacts: 0,
    details: { ...EMPTY_MENTOR_DETAILS, linkedin: "https://linkedin.com/in/rosa" }, files: docs.map(view),
  });
  const mentors = {
    get: async () => record(), getByUser: async (id: string) => (id === "owner" ? record() : null),
    listByStatus: async () => [record()], addView: async () => {},
  } as unknown as MentorRepository;
  const profiles = { get: async (id: string) => ({ birthYear: id === "menor" ? 2011 : 2000, guardianConsentAt: null }) } as unknown as ProfileRepository;
  const service = new MentorDocumentService(
    {
      list: async () => docs.slice(),
      get: async (id) => docs.find((d) => d.id === id) ?? null,
      add: async (d) => void docs.push(d),
      remove: async (id) => void docs.splice(docs.findIndex((d) => d.id === id), 1),
      setShared: async (id, shared) => void (docs.find((d) => d.id === id)!.shared = shared),
      setReview: async (id, status, note) => void Object.assign(docs.find((d) => d.id === id)!, { status, note }),
    },
    mentors, profiles,
    { put: async (k) => void stored.add(k), get: async (k) => (stored.has(k) ? { body: PDF, contentType: "application/pdf" } : null), delete: async (k) => void stored.delete(k) },
    clock, hasher, audit,
  );
  const profile = new MentorService(mentors, profiles, {} as never, clock, hasher, audit, { sendOtp: async () => {}, send: async () => {} }, "");
  return { service, profile, docs, stored };
}

describe("documentos del mentor", () => {
  it("solo acepta PDF o imágenes, hasta 6, y un CV reemplaza al anterior", async () => {
    const { service, docs, stored } = setup();
    await expect(service.add("owner", new TextEncoder().encode("<html>"), { kind: "cv", title: "CV", shared: true })).rejects.toMatchObject({ code: "FILE_TYPE" });
    await expect(service.add("otra", PDF, { kind: "cv", title: "CV", shared: true })).rejects.toMatchObject({ code: "NO_MENTOR_PROFILE" });
    await service.add("owner", PDF, { kind: "cv", title: "CV viejo", shared: true });
    await service.add("owner", PDF, { kind: "cv", title: "CV nuevo", shared: true });
    expect([docs.length, stored.size, docs[0]!.title]).toEqual([1, 1, "CV nuevo"]);
    for (let i = 0; i < 5; i++) await service.add("owner", PDF, { kind: "certificado", title: `C${i}`, shared: false });
    await expect(service.add("owner", PDF, { kind: "certificado", title: "extra", shared: false })).rejects.toMatchObject({ code: "TOO_MANY_DOCUMENTS" });
  });

  it("la constancia nunca se comparte, aunque se pida", async () => {
    const { service, docs } = setup();
    await service.add("owner", PDF, { kind: "constancia", title: "Matrícula", shared: true });
    expect(docs[0]!.shared).toBe(false);
    await expect(service.setShared("owner", docs[0]!.id, true)).rejects.toMatchObject({ status: 409 });
  });

  it("un documento compartido lo abre quien puede contactar; rechazado, ya no", async () => {
    const { service, profile, docs } = setup();
    await service.add("owner", PDF, { kind: "cv", title: "CV de Rosa", shared: true });
    const id = docs[0]!.id;
    await expect(service.read(id, owner)).resolves.toBeTruthy();
    await expect(service.read(id, moderator)).resolves.toBeTruthy();
    await expect(service.read(id, adult)).resolves.toBeTruthy();
    await expect(service.read(id, minor)).rejects.toMatchObject({ status: 404 });
    await expect(service.read(id, null)).rejects.toMatchObject({ status: 404 });

    const seen = await profile.get("m1", adult);
    expect([seen.documents[0]!.verified, !!seen.documents[0]!.url, seen.details.linkedin]).toEqual([false, true, "https://linkedin.com/in/rosa"]);
    // Quien no puede contactar solo sabe que existe: ni título ni enlace.
    const hidden = await profile.get("m1", minor);
    expect([hidden.documents[0]!.title, hidden.documents[0]!.url, hidden.hasLinks, hidden.details.linkedin]).toEqual(["", null, true, ""]);
    expect(JSON.stringify(await profile.list())).not.toMatch(/linkedin\.com|mentor-docs/);

    await service.review("mod", id, { status: "rechazado", note: "No es un CV" });
    expect((await profile.get("m1", adult)).documents).toEqual([]);
    await expect(service.read(id, adult)).rejects.toMatchObject({ status: 404 });
  });

  it("los estudios quedan verificados solo con constancia o título aprobado", async () => {
    const { service, profile, docs } = setup();
    await service.add("owner", PDF, { kind: "constancia", title: "Matrícula", shared: false });
    expect((await profile.list()).items[0]!.verifiedStudies).toBe(false);
    await service.review("mod", docs[0]!.id, { status: "verificado" });
    expect((await profile.list()).items[0]!.verifiedStudies).toBe(true);
    await service.review("mod", docs[0]!.id, { status: "rechazado", note: "Ilegible" });
    expect([(await profile.list()).items[0]!.verifiedStudies, docs[0]!.note]).toEqual([false, "Ilegible"]);
  });
});
