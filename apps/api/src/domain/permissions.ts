import type { Role } from "@chaski/contracts";
import { DomainError } from "./errors";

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

const COMMUNITY: readonly Role[] = ["joven", "mentor"];
const HELPERS: readonly Role[] = ["curador", "moderador"];

export function permissionsFor(roles: readonly Role[]): Set<Permission> {
  // Un estudiante o mentor nunca suma permisos del panel, aunque la base diga otra cosa.
  const community = !roles.includes("admin") && roles.some((r) => COMMUNITY.includes(r));
  const set = new Set<Permission>(BASE);
  for (const role of roles) {
    if (community && HELPERS.includes(role)) continue;
    for (const p of BY_ROLE[role] ?? []) set.add(p);
  }
  return set;
}

/** Reglas para cambiar roles desde el panel: cada cuenta cumple un solo papel. */
export function checkRoleChange(current: readonly Role[], next: readonly Role[]): void {
  const fail = (message: string) => new DomainError("ROLE_RULE", message, 409);
  if (next.includes("admin") !== current.includes("admin")) throw fail("El administrador es solo el propietario; no se da ni se quita desde el panel");
  if (next.includes("admin")) {
    if (next.length > 1) throw fail("La cuenta administradora no tiene otros roles");
    return;
  }
  if (next.includes("tutor")) throw fail("El tutor autoriza desde su correo; no necesita un rol");
  if (!next.length) throw fail("La cuenta necesita un rol");
  const helper = next.some((r) => HELPERS.includes(r));
  if (helper && next.some((r) => COMMUNITY.includes(r))) throw fail("Un estudiante o mentor no puede entrar al panel. Usa otra cuenta para tu ayudante");
  if (helper && current.includes("mentor")) throw fail("Es una cuenta de mentor. Usa otra cuenta para tu ayudante");
}

export function can(roles: readonly Role[], permission: Permission): boolean {
  return permissionsFor(roles).has(permission);
}
