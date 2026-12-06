import type { Role } from "@chaski/contracts";
import { fileUrl } from "./image";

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

export const avatarUrl = fileUrl;
