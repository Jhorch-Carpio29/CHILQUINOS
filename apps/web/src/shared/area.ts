import { useRouterState } from "@tanstack/react-router";
import { STAFF_ROLES, useSession } from "../features/auth/useSession";
import type { IconName } from "./ui/Icon";

/** Parte del sitio en la que está la persona. Cada una tiene su color (ver styles.css). */
export type Area = "publico" | "estudiante" | "mentor" | "admin";

export const AREA_INFO: Record<Area, { label: string; hint: string; icon: IconName }> = {
  publico: { label: "Sitio público", hint: "Cualquiera puede verlo", icon: "globe" },
  estudiante: { label: "Área de estudiante", hint: "Tu ruta, avisos y fechas", icon: "book" },
  mentor: { label: "Área de mentor", hint: "Tu perfil para orientar", icon: "users" },
  admin: { label: "Administración", hint: "Control de todo Chaski", icon: "shield" },
};

export function useArea(): Area {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { user, hasRole, onlyStaff } = useSession();
  if (path.startsWith("/admin") && hasRole(...STAFF_ROLES)) return "admin";
  if (path === "/ser-mentor") return "mentor";
  if (!user) return "publico";
  if (onlyStaff) return path === "/perfil" ? "admin" : "publico";
  if (path === "/mi-ruta" || path === "/avisos") return "estudiante";
  return hasRole("mentor") && !hasRole("joven") ? "mentor" : "estudiante";
}
