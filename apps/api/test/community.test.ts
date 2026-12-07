import { describe, expect, it } from "vitest";
import { EMPTY_MENTOR_DETAILS } from "@chaski/contracts";
import type { Opportunity, Profile } from "@chaski/contracts";
import { buildRoute } from "../src/domain/route";
import { contactBlockedReason } from "../src/domain/consent";
import { FollowService, type FollowRepository, type NotifyMessage } from "../src/application/use-cases/follows";
import { MentorService, type MentorRecord, type MentorRepository } from "../src/application/use-cases/mentors";
import type { ProfileRepository } from "../src/application/use-cases/profile";
import type { Hasher, UserRecord } from "../src/application/ports";

const now = new Date("2026-12-05T12:00:00Z");
const clock = { now: () => now };
let n = 0;
const hasher: Hasher = { sha256: async (v) => v, randomToken: () => "t", randomDigits: () => "1", id: () => `id${++n}` };

const opp = (o: Partial<Opportunity>): Opportunity => ({
  id: "o", kind: "curso", title: "Curso", summary: "", requirements: null, institutionId: null, institutionName: null,
  city: null, costPenPerMonth: null, opensAt: null, closesAt: null, sourceUrl: "https://x.pe", verifiedAt: "", status: "vigente", imageUrl: null, ...o,
});
const profile = (p: Partial<Profile>): Profile => ({
  birthYear: 2000, schoolYear: null, interests: [], monthlyBudgetPen: null, wantsToLeave: null,
  guardianEmail: null, guardianConsentAt: null, ...p,
});

describe("menores en el límite de los 18", () => {
  it("pide autorización cuando el año no garantiza la mayoría de edad", () => {
    expect(contactBlockedReason({ birthYear: 2008, guardianConsentAt: null }, now)).toBeTruthy();
    expect(contactBlockedReason({ birthYear: 2007, guardianConsentAt: null }, now)).toBeNull();
  });
});

describe("ruta personalizada", () => {
  it("descarta lo caro, cerrado o lejano y ordena por interés", () => {
    const items = buildRoute(
      profile({ interests: ["Enfermería"], monthlyBudgetPen: 200, wantsToLeave: false }),
      [
        opp({ id: "cara", costPenPerMonth: 900 }),
        opp({ id: "cerrada", status: "cerrada" }),
        opp({ id: "lejos", city: "Lima" }),
        opp({ id: "otra", city: "Ayacucho" }),
        opp({ id: "enf", title: "Técnico en enfermeria", city: "Huamanga" }),
      ],
      now,
    );
    expect(items.map((i) => i.opportunity.id)).toEqual(["enf", "otra"]);
    expect(items[0]!.reasons[0]).toContain("Enfermería");
  });
});

describe("avisos", () => {
  it("no duplica al repetir el Cron y respeta la preferencia de correo", async () => {
    const seen = new Set<string>();
    const queued: NotifyMessage[] = [];
    const repo = {
      followsClosingFrom: async () => [
        { userId: "a", email: "a@x.pe", emailOptIn: true, opportunityId: "o1", title: "Beca", closesAt: "2026-12-12" },
        { userId: "b", email: "b@x.pe", emailOptIn: false, opportunityId: "o1", title: "Beca", closesAt: "2026-12-12" },
      ],
      insertNotification: async (x: { userId: string; opportunityId: string; milestone: number }) => {
        const k = `${x.userId}|${x.opportunityId}|${x.milestone}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      },
    } as unknown as FollowRepository;
    const svc = new FollowService(
      repo, { send: async (m) => void queued.push(m) }, { sendOtp: async () => {}, send: async () => {} }, clock, hasher, "",
    );
    expect(await svc.generateDueNotifications()).toBe(2);
    expect(await svc.generateDueNotifications()).toBe(0);
    expect(queued.map((q) => q.to)).toEqual(["a@x.pe"]);
  });
});

describe("contacto de mentores", () => {
  const record: MentorRecord = {
    id: "m1", userId: "owner", displayName: "Rosa", photoUrl: null, highSchool: null, graduationYear: null, situation: "egresado", career: "Enfermería",
    institution: "UNSCH", city: "Ayacucho", story: "", realCosts: null, helpsWith: [], schedule: null, languages: [],
    whatsappNumber: "+51 999999999", status: "aprobado", featured: false, reviewNote: null, views: 0, contacts: 0, files: [], details: EMPTY_MENTOR_DETAILS,
  };
  const viewer: UserRecord = { id: "v", email: "v@x.pe", name: null, roles: ["joven"], createdAt: "" };
  const make = (p: Profile | null, m: MentorRecord = record) =>
    new MentorService(
      { get: async () => m, listByStatus: async () => [m], getByUser: async () => null, addView: async () => {} } as unknown as MentorRepository,
      { get: async () => p } as unknown as ProfileRepository,
      {} as never, clock, hasher, { record: async () => {} }, { sendOtp: async () => {}, send: async () => {} }, "",
    );

  it("oculta el número a visitantes, a menores sin permiso y en el listado", async () => {
    expect((await make(profile({})).get("m1", null)).whatsappUrl).toBeNull();
    expect((await make(profile({ birthYear: 2010 })).get("m1", viewer)).whatsappUrl).toBeNull();
    expect(JSON.stringify(await make(profile({})).list())).not.toContain("999999999");
  });

  it("entrega el enlace a un adulto sin exponer el campo del número", async () => {
    const m = await make(profile({})).get("m1", viewer);
    expect(m.whatsappUrl).toContain("https://wa.me/51999999999");
    expect(m).not.toHaveProperty("whatsappNumber");
  });

  it("no muestra un mentor pausado y exige ser adulto para postular", async () => {
    await expect(make(profile({}), { ...record, status: "pausado" }).get("m1", viewer)).rejects.toMatchObject({ status: 404 });
    await expect(make(profile({ birthYear: 2010 })).saveMine(viewer, { birthYear: 2000 } as never)).rejects.toMatchObject({ status: 403 });
  });
});

describe("anuncio de convocatoria nueva", () => {
  it("avisa una sola vez a cada joven y solo envía correo a quien lo permite", async () => {
    const seen = new Set<string>();
    const queued: NotifyMessage[] = [];
    const repo = {
      youthRecipients: async () => [
        { userId: "a", email: "a@x.pe", emailOptIn: true },
        { userId: "b", email: "b@x.pe", emailOptIn: false },
      ],
      insertNotification: async (x: { userId: string; milestone: number }) => {
        const k = `${x.userId}|${x.milestone}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      },
    } as unknown as FollowRepository;
    const svc = new FollowService(
      repo, { send: async (m) => void queued.push(m) }, { sendOtp: async () => {}, send: async () => {} }, clock, hasher, "",
    );
    const opportunity = { id: "o1", title: "Beca", closesAt: "2027-01-10" };
    expect(await svc.announce(opportunity)).toEqual({ notified: 2, emails: 1 });
    expect(await svc.announce(opportunity)).toEqual({ notified: 0, emails: 0 });
    expect(queued[0]!.title).toContain("2027-01-10");
  });
});
