import { describe, expect, it } from "vitest";
import { AccountService, type AccountRecord, type AccountRepository } from "../src/application/use-cases/account";
import type { FileStorage, Hasher, UserRecord } from "../src/application/ports";
import { canViewAvatar } from "../src/domain/avatar";
import { detectImage } from "../src/domain/image";

const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
let n = 0;
const hasher: Hasher = { sha256: async (v) => v, randomToken: () => "t", randomDigits: () => "1", id: () => `f${++n}` };
const user = (id: string, roles: UserRecord["roles"] = ["joven"]): UserRecord => ({ id, email: `${id}@x.pe`, name: null, roles, createdAt: "" });

function setup(mentorStatus: string | null = null, storage = true) {
  const record: AccountRecord = { name: null, bio: null, community: null, avatarKey: null, mentorStatus };
  const saved = new Map<string, Uint8Array>();
  const repo: AccountRepository = {
    get: async () => record,
    update: async (_id, i) => void Object.assign(record, i),
    setAvatarKey: async (_id, key) => void (record.avatarKey = key),
    sendMentorToReview: async () => {
      if (record.mentorStatus === "aprobado") record.mentorStatus = "pendiente";
    },
  };
  const files: FileStorage = {
    put: async (k, b) => void saved.set(k, b),
    get: async (k) => (saved.has(k) ? { body: saved.get(k)!, contentType: "image/jpeg" } : null),
    delete: async (k) => void saved.delete(k),
  };
  return { svc: new AccountService(repo, storage ? files : null, hasher), saved, record };
}

describe("fotos de perfil", () => {
  it("reconoce imágenes por sus bytes", () => {
    expect(detectImage(JPG)?.ext).toBe("jpg");
    expect(detectImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
  });

  it("protege la foto de un estudiante y publica la de un mentor aprobado", () => {
    const student = { id: "a", mentorStatus: null };
    expect(canViewAvatar(null, student)).toBe(false);
    expect(canViewAvatar(user("b"), student)).toBe(false);
    expect(canViewAvatar(user("a"), student)).toBe(true);
    expect(canViewAvatar(user("z", ["admin"]), student)).toBe(true);
    expect(canViewAvatar(user("m", ["moderador"]), student)).toBe(false);
    expect(canViewAvatar(user("m", ["moderador"]), { id: "a", mentorStatus: "pendiente" })).toBe(true);
    expect(canViewAvatar(null, { id: "a", mentorStatus: "aprobado" })).toBe(true);
  });

  it("reemplaza la foto, borra la anterior y devuelve el mentor a revisión", async () => {
    const { svc, saved, record } = setup("aprobado");
    await svc.setAvatar("a", JPG);
    const first = record.avatarKey!;
    const account = await svc.setAvatar("a", JPG);
    expect(saved.has(first)).toBe(false);
    expect(saved.size).toBe(1);
    expect(account.avatarUrl).toBe(`/v1/files/${record.avatarKey}`);
    expect(record.mentorStatus).toBe("pendiente");
    await expect(svc.readAvatar("a", record.avatarKey!.split("/")[2]!, user("b"))).rejects.toMatchObject({ status: 404 });
    await expect(svc.readAvatar("a", record.avatarKey!.split("/")[2]!, user("a"))).resolves.toBeTruthy();
  });

  it("rechaza archivos falsos o enormes y avisa si R2 no está activo", async () => {
    await expect(setup().svc.setAvatar("a", new TextEncoder().encode("hola"))).rejects.toMatchObject({ code: "FILE_TYPE" });
    await expect(setup().svc.setAvatar("a", new Uint8Array(3 * 1024 * 1024))).rejects.toMatchObject({ code: "FILE_TOO_BIG" });
    await expect(setup(null, false).svc.setAvatar("a", JPG)).rejects.toMatchObject({ code: "PHOTOS_OFF" });
  });
});
