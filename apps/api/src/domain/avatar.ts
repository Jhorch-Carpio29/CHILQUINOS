import type { Role } from "@chaski/contracts";

export const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export interface ImageType {
  ext: "jpg" | "png" | "webp";
  mime: "image/jpeg" | "image/png" | "image/webp";
}

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);

/** Reconoce la imagen por sus primeros bytes: no se confía en lo que declara el cliente. */
export function detectImage(bytes: Uint8Array): ImageType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return { ext: "jpg", mime: "image/jpeg" };
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { ext: "png", mime: "image/png" };
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

/** Quién puede ver la foto de una persona (ADR 0003: hay menores de edad). */
export function canViewAvatar(
  viewer: { id: string; roles: readonly Role[] } | null,
  owner: { id: string; mentorStatus: string | null },
): boolean {
  if (owner.mentorStatus === "aprobado") return true;
  if (!viewer) return false;
  if (viewer.id === owner.id || viewer.roles.includes("admin")) return true;
  return owner.mentorStatus !== null && viewer.roles.includes("moderador");
}

export const avatarUrl = (key: string | null) => (key ? `/v1/files/${key}` : null);
