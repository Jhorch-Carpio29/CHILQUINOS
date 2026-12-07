import type { ReactNode } from "react";
import { Link, useSearch } from "@tanstack/react-router";
import { STAFF_ROLES, useSession } from "../auth/useSession";
import { ActivityAdmin } from "./ActivityAdmin";
import { InstitutionsAdmin } from "./InstitutionsAdmin";
import { MentorsAdmin } from "./MentorsAdmin";
import { OpportunitiesAdmin } from "./OpportunitiesAdmin";
import { OverviewAdmin } from "./OverviewAdmin";
import { SiteAdmin } from "./SiteAdmin";
import { UsersAdmin } from "./UsersAdmin";
import type { AdminTab } from "./tabs";
import type { Role } from "@chaski/contracts";
import { Icon, type IconName } from "../../shared/ui/Icon";
import { ROLE_INFO, mainRole } from "../../shared/roles";
import { Skeleton } from "../../shared/ui/Skeleton";

const TABS: Record<AdminTab, { label: string; subtitle: string; icon: IconName; roles: Role[]; panel: ReactNode }> = {
  resumen: { label: "Resumen", subtitle: "Cómo va Chaski hoy.", icon: "chart", roles: ["admin"], panel: <OverviewAdmin /> },
  catalogo: { label: "Convocatorias", subtitle: "Publica, edita y avisa a los estudiantes.", icon: "calendar", roles: ["admin", "curador"], panel: <OpportunitiesAdmin /> },
  instituciones: { label: "Instituciones", subtitle: "Universidades, institutos y entidades.", icon: "building", roles: ["admin", "curador"], panel: <InstitutionsAdmin /> },
  portada: { label: "Portada", subtitle: "Las fotos que ven al entrar a Chaski.", icon: "camera", roles: ["admin"], panel: <SiteAdmin /> },
  mentores: { label: "Mentores", subtitle: "Aprueba perfiles y atiende reportes.", icon: "shield", roles: ["admin", "moderador"], panel: <MentorsAdmin /> },
  usuarios: { label: "Usuarios y roles", subtitle: "Quién puede hacer qué.", icon: "users", roles: ["admin"], panel: <UsersAdmin /> },
  actividad: { label: "Actividad", subtitle: "Quién hizo cada cambio importante.", icon: "flag", roles: ["admin"], panel: <ActivityAdmin /> },
};

export function AdminPage() {
  const { user, loading, hasRole } = useSession();
  const { seccion } = useSearch({ from: "/admin" });
  if (loading) return <Skeleton />;
  if (!user || !hasRole(...STAFF_ROLES)) {
    return <div className="card mx-auto max-w-md text-center"><p>{user ? "Tu cuenta no tiene acceso al panel." : "Ingresa con una cuenta de administración."}</p><Link to={user ? "/inicio" : "/ingresar"} className="btn mt-3">{user ? "Ir a mi espacio" : "Ingresar"}</Link></div>;
  }
  const visible = (Object.keys(TABS) as AdminTab[]).filter((id) => hasRole(...TABS[id].roles));
  const tab = seccion && visible.includes(seccion) ? seccion : visible[0]!;
  const current = TABS[tab];

  return (
    <div className="grid gap-6 lg:grid-cols-[15rem_1fr]">
      <aside className="card h-fit min-w-0 p-2 lg:sticky lg:top-24">
        <p className="hidden px-3 pb-3 pt-2 text-xs font-bold uppercase tracking-widest text-stone-500 lg:block">Panel de {ROLE_INFO[mainRole(user.roles)].label}</p>
        <nav aria-label="Secciones del panel" className="flex gap-1 overflow-x-auto lg:flex-col">
          {visible.map((id) => (
            <Link
              key={id}
              to="/admin"
              search={{ seccion: id }}
              aria-current={tab === id ? "page" : undefined}
              // En el celular las pestañas se desplazan de lado: la activa debe quedar a la vista.
              ref={tab === id ? (el: HTMLAnchorElement | null) => { if (el?.parentElement) el.parentElement.scrollLeft = el.offsetLeft - el.parentElement.offsetLeft - 8; } : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${tab === id ? "bg-gradient-to-r from-clay to-orange-600 text-white shadow-md" : "text-stone-600 hover:bg-stone-100 hover:text-ink"}`}
            >
              <Icon name={TABS[id].icon} className="h-4 w-4" /> {TABS[id].label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0 space-y-5">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">{current.label}</h1>
          <p className="mt-1 text-stone-600">{current.subtitle}</p>
        </div>
        {current.panel}
      </div>
    </div>
  );
}
