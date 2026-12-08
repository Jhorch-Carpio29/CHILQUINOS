import { describe, expect, it } from "vitest";
import { AuthService } from "../src/application/use-cases/auth";
import type { Hasher, OtpRepository, SessionRepository, UserRecord, UserRepository } from "../src/application/ports";
import { can, checkRoleChange } from "../src/domain/permissions";
import { contactBlockedReason } from "../src/domain/consent";
import { keywords } from "../src/application/use-cases/chat";
import { milestoneFor, daysUntil } from "../src/domain/milestones";

const sha = async (v: string) => `h(${v})`;

function setup(adminEmails: string[] = []) {
  const users = new Map<string, UserRecord>();
  const otps: { id: string; email: string; codeHash: string; expiresAt: string; used: boolean; attempts: number }[] = [];
  const sessions = new Map<string, string>();
  const extended: [string, string][] = [];
  const sent: { to: string; code: string }[] = [];
  let now = new Date("2026-12-05T12:00:00Z");
  let n = 0;
  let digits = "123456";
  const hits = new Map<string, number>();

  const userRepo: UserRepository = {
    findByEmail: async (e) => [...users.values()].find((u) => u.email === e) ?? null,
    findById: async (id) => users.get(id) ?? null,
    create: async (email) => {
      const u: UserRecord = { id: `u${++n}`, email, name: null, roles: [], createdAt: now.toISOString() };
      users.set(u.id, u);
      return u;
    },
    count: async () => users.size,
    addRole: async (id, role) => void users.get(id)!.roles.push(role),
    setRoles: async (id, roles) => void (users.get(id)!.roles = roles),
    list: async () => [...users.values()],
    avatarKeys: async () => new Map(),
    setName: async (id, name) => void (users.get(id)!.name = name),
    setBlocked: async (id, blocked) => void (users.get(id)!.blocked = blocked),
  };
  const hashes = new Map<string, string>();
  const otpRepo: OtpRepository = {
    create: async (email, codeHash, expiresAt) => void otps.push({ id: `o${otps.length}`, email, codeHash, expiresAt, used: false, attempts: 0 }),
    findActive: async (email, nowIso) => {
      const o = [...otps].reverse().find((x) => x.email === email && !x.used && x.expiresAt > nowIso);
      return o ? { id: o.id, codeHash: o.codeHash, attempts: o.attempts } : null;
    },
    incrementAttempts: async (id) => void otps.find((o) => o.id === id)!.attempts++,
    markUsed: async (id) => void (otps.find((o) => o.id === id)!.used = true),
  };
  const sessionRepo: SessionRepository = {
    create: async (hash, userId) => void sessions.set(hash, userId),
    findUser: async (hash) => (sessions.has(hash) ? users.get(sessions.get(hash)!) ?? null : null),
    extend: async (hash, expiresAt) => void extended.push([hash, expiresAt]),
    delete: async (hash) => void sessions.delete(hash),
    deleteAll: async (userId) => {
      for (const [hash, id] of sessions) if (id === userId) sessions.delete(hash);
    },
  };
  const hasher: Hasher = {
    sha256: sha,
    randomToken: () => "tok",
    randomDigits: () => digits,
    id: () => `id${++n}`,
  };
  const svc = new AuthService({
    users: userRepo,
    otps: otpRepo,
    sessions: sessionRepo,
    mailer: { sendOtp: async (to, code) => void sent.push({ to, code }), send: async () => {} },
    clock: { now: () => now },
    hasher,
    limiter: {
      hit: async (key) => {
        hits.set(key, (hits.get(key) ?? 0) + 1);
        return hits.get(key)! <= 3;
      },
    },
    adminEmails,
    credentials: {
      passwordHash: async (id) => hashes.get(id) ?? null,
      setPassword: async (id, hash) => void hashes.set(id, hash),
    },
    passwords: { hash: async (p) => `p(${p})`, verify: async (p, stored) => stored === `p(${p})` },
  });
  return { svc, sent, extended, users, setNow: (d: Date) => (now = d), setDigits: (d: string) => (digits = d) };
}

describe("AuthService", () => {
  it("registra, valida el código y crea sesión con rol joven", async () => {
    const { svc, sent } = setup();
    await svc.requestOtp("Ana@Mail.com");
    expect(sent[0]).toEqual({ to: "ana@mail.com", code: "123456" });
    const { token, user } = await svc.verifyOtp("ana@mail.com", "123456");
    expect(user.roles).toEqual(["joven"]);
    expect((await svc.authenticate(token))?.email).toBe("ana@mail.com");
  });

  it("asigna admin a los correos configurados", async () => {
    const { svc } = setup(["boss@mail.com"]);
    await svc.requestOtp("boss@mail.com");
    const { user } = await svc.verifyOtp("boss@mail.com", "123456");
    expect(user.roles).toEqual(["admin"]);
  });

  it("no vuelve a agregar el rol de estudiante a quien el admin se lo cambió", async () => {
    const { svc, setDigits, users } = setup();
    await svc.requestOtp("c@mail.com");
    const first = await svc.verifyOtp("c@mail.com", "123456");
    users.get(first.user.id)!.roles = ["curador"];
    setDigits("222222");
    await svc.requestOtp("c@mail.com");
    expect((await svc.verifyOtp("c@mail.com", "222222")).user.roles).toEqual(["curador"]);
  });

  it("rechaza código incorrecto, vencido o reutilizado", async () => {
    const { svc, setNow } = setup();
    await svc.requestOtp("a@mail.com");
    await expect(svc.verifyOtp("a@mail.com", "000000")).rejects.toMatchObject({ status: 401 });
    await svc.verifyOtp("a@mail.com", "123456");
    await expect(svc.verifyOtp("a@mail.com", "123456")).rejects.toMatchObject({ status: 401 });
    await svc.requestOtp("b@mail.com").catch(() => {});
    setNow(new Date("2026-12-05T12:11:00Z"));
    await expect(svc.verifyOtp("b@mail.com", "123456")).rejects.toMatchObject({ status: 401 });
  });

  it("renueva la sesión 90 días desde la última visita", async () => {
    const { svc, extended } = setup();
    await svc.renew("tok");
    expect(extended).toEqual([["h(tok)", "2027-03-05T12:00:00.000Z"]]);
  });

  it("limita las solicitudes de código", async () => {
    const { svc } = setup();
    for (let i = 0; i < 3; i++) await svc.requestOtp("a@mail.com");
    await expect(svc.requestOtp("a@mail.com")).rejects.toMatchObject({ status: 429 });
  });
});

describe("contraseña", () => {
  const account = { email: "Rosa@Mail.com", code: "123456", password: "chilcas2027", name: "Rosa" };

  it("crea la cuenta con el código y luego entra solo con correo y contraseña", async () => {
    const { svc } = setup();
    await svc.requestOtp(account.email);
    const created = await svc.register(account);
    expect(created.user).toMatchObject({ email: "rosa@mail.com", name: "Rosa", roles: ["joven"] });
    expect((await svc.login("rosa@mail.com", "chilcas2027")).user.id).toBe(created.user.id);
    await expect(svc.login("rosa@mail.com", "otra-clave")).rejects.toMatchObject({ status: 401 });
    await expect(svc.login("nadie@mail.com", "chilcas2027")).rejects.toMatchObject({ status: 401 });
  });

  it("quien se registra como mentor no queda como estudiante, y el tipo no cambia cuentas existentes", async () => {
    const { svc, setDigits } = setup();
    await svc.requestOtp(account.email);
    expect((await svc.register({ ...account, as: "mentor" })).user.roles).toEqual(["mentor"]);
    setDigits("222222");
    await svc.requestOtp(account.email);
    expect((await svc.register({ ...account, code: "222222", as: "joven" })).user.roles).toEqual(["mentor"]);
  });

  it("no se puede poner contraseña sin el código del correo", async () => {
    const { svc } = setup(["boss@mail.com"]);
    await expect(svc.register({ ...account, email: "boss@mail.com" })).rejects.toMatchObject({ status: 401 });
  });

  it("una cuenta suspendida no entra", async () => {
    const { svc } = setup();
    await svc.requestOtp(account.email);
    const { user, token } = await svc.register(account);
    await svc.setBlocked(user.id, true);
    expect(await svc.authenticate(token)).toBeNull();
    await expect(svc.login(account.email, account.password)).rejects.toMatchObject({ status: 403 });
  });
});

describe("permisos", () => {
  it("el admin hereda todo y el joven no gestiona catálogo", () => {
    expect(can(["admin"], "users:manage")).toBe(true);
    expect(can(["admin"], "catalog:write")).toBe(true);
    expect(can(["joven"], "catalog:write")).toBe(false);
    expect(can(["joven"], "mentor:contact")).toBe(true);
    expect(can([], "mentor:contact")).toBe(false);
  });
});

describe("consentimiento de menores", () => {
  const now = new Date("2026-12-05T00:00:00Z");
  it("bloquea a menores sin tutor y deja pasar a adultos o con consentimiento", () => {
    expect(contactBlockedReason({ birthYear: 2010, guardianConsentAt: null }, now)).toBeTruthy();
    expect(contactBlockedReason({ birthYear: 2010, guardianConsentAt: "2026-01-01" }, now)).toBeNull();
    expect(contactBlockedReason({ birthYear: 2000, guardianConsentAt: null }, now)).toBeNull();
    expect(contactBlockedReason(null, now)).toBeTruthy();
  });
});

describe("hitos de aviso", () => {
  const now = new Date("2026-12-05T10:00:00Z");
  it("avisa a 30, 7 y 1 día y no otros días", () => {
    expect(milestoneFor("2027-01-04", now)).toBe(30);
    expect(milestoneFor("2026-12-12", now)).toBe(7);
    expect(milestoneFor("2026-12-06", now)).toBe(1);
    expect(milestoneFor("2026-12-10", now)).toBeNull();
    expect(daysUntil("2026-12-01", now)).toBeLessThan(0);
  });
});

describe("palabras clave del chat", () => {
  it("normaliza plurales, acentos y descarta palabras vacías", () => {
    expect(keywords("¿Qué becas hay para enfermería?")).toEqual(["beca", "enfermeria"]);
  });
});

describe("roles", () => {
  it("un estudiante o mentor no obtiene permisos del panel", () => {
    expect(can(["mentor", "curador", "moderador"], "catalog:write")).toBe(false);
    expect(can(["joven", "moderador"], "mentor:moderate")).toBe(false);
    expect(can(["curador"], "catalog:write")).toBe(true);
  });
  it("desde el panel no se mezclan roles ni se reparte el de administrador", () => {
    expect(() => checkRoleChange(["mentor"], ["mentor", "curador"])).toThrow();
    expect(() => checkRoleChange(["mentor"], ["moderador"])).toThrow();
    expect(() => checkRoleChange(["joven"], ["admin"])).toThrow();
    expect(() => checkRoleChange(["admin"], ["joven"])).toThrow();
    expect(() => checkRoleChange(["joven"], ["curador", "moderador"])).not.toThrow();
    expect(() => checkRoleChange(["mentor"], ["joven", "mentor"])).not.toThrow();
  });
});
