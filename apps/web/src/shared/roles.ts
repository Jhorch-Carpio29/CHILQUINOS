import type { Role } from "@chaski/contracts";

interface RoleInfo {
  label: string;
  does: string;
  badge: string;
  /** Franja de color que identifica el rol en cabeceras y tarjetas. */
  band: string;
}

export const ROLE_INFO: Record<Role, RoleInfo> = {
  admin: { label: "Administrador", does: "Control total: usuarios, roles, catálogo y moderación.", badge: "bg-violet-100 text-violet-800", band: "from-violet-800 to-indigo-600" },
  moderador: { label: "Moderador", does: "Aprueba mentores y atiende reportes.", badge: "bg-fuchsia-100 text-fuchsia-800", band: "from-fuchsia-800 to-purple-700" },
  curador: { label: "Curador", does: "Publica y verifica convocatorias.", badge: "bg-cyan-100 text-cyan-800", band: "from-cyan-700 to-sky-800" },
  mentor: { label: "Mentor", does: "Comparte su experiencia y orienta a estudiantes.", badge: "bg-emerald-100 text-emerald-800", band: "from-emerald-700 to-teal-800" },
  tutor: { label: "Tutor", does: "Autoriza el contacto de menores con mentores.", badge: "bg-stone-200 text-stone-800", band: "from-neutral-600 to-neutral-800" },
  joven: { label: "Estudiante", does: "Arma su ruta, sigue convocatorias y contacta mentores.", badge: "bg-sky-100 text-sky-800", band: "from-blue-700 to-sky-600" },
};

const ORDER: Role[] = ["admin", "moderador", "curador", "mentor", "tutor", "joven"];

export const sortRoles = (roles: readonly Role[]) => ORDER.filter((r) => roles.includes(r));
export const mainRole = (roles: readonly Role[]): Role => sortRoles(roles)[0] ?? "joven";
