import type { Role } from "@chaski/contracts";

export const PERMISSIONS = [
  "catalog:read",
  "catalog:write",
  "mentor:apply",
  "mentor:moderate",
  "mentor:contact",
  "report:create",
  "report:review",
  "users:manage",
  "courses:write",
  "audit:read",
  "chat:use",
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const BASE: Permission[] = ["catalog:read", "chat:use"];

const BY_ROLE: Record<Role, Permission[]> = {
  joven: [...BASE, "mentor:apply", "mentor:contact", "report:create"],
  tutor: [...BASE],
  mentor: [...BASE, "mentor:apply"],
  curador: [...BASE, "catalog:write"],
  moderador: [...BASE, "mentor:moderate", "report:review"],
  // El administrador hereda todos los permisos.
  admin: [...PERMISSIONS],
};

export function permissionsFor(roles: readonly Role[]): Set<Permission> {
  const set = new Set<Permission>(BASE);
  for (const role of roles) for (const p of BY_ROLE[role] ?? []) set.add(p);
  return set;
}

export function can(roles: readonly Role[], permission: Permission): boolean {
  return permissionsFor(roles).has(permission);
}
