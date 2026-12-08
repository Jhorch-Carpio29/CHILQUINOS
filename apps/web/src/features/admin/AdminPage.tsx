import type { ReactNode } from "react";
import { Link, useSearch } from "@tanstack/react-router";
import { STAFF_ROLES, useSession } from "../auth/useSession";
import { ActivityAdmin } from "./ActivityAdmin";
import { InstitutionsAdmin } from "./InstitutionsAdmin";
import { MentorsAdmin } from "./MentorsAdmin";
import { OpportunitiesAdmin } from "./OpportunitiesAdmin";
import { OverviewAdmin } from "./OverviewAdmin";
import { PostsAdmin } from "./PostsAdmin";
import { SiteAdmin } from "./SiteAdmin";
import { UsersAdmin } from "./UsersAdmin";
import { CoursesAdmin } from "./CoursesAdmin";
import { GalleryAdmin } from "./GalleryAdmin";
import { InboxAdmin } from "./InboxAdmin";
import { ADMIN_TABS, TAB_INFO, type AdminTab } from "./tabs";
import { Icon } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";

const PANELS: Record<AdminTab, ReactNode> = {
  resumen: <OverviewAdmin />,
  catalogo: <OpportunitiesAdmin />,
  instituciones: <InstitutionsAdmin />,
  cursos: <CoursesAdmin />,
  galeria: <GalleryAdmin />,
  portada: <SiteAdmin />,
  comunicados: <PostsAdmin key="aviso" kind="aviso" />,
  preguntas: <PostsAdmin key="faq" kind="faq" />,
  mentores: <MentorsAdmin />,
  mensajes: <InboxAdmin />,
  usuarios: <UsersAdmin />,
  actividad: <ActivityAdmin />,
};

export function AdminPage() {
  const { user, loading, hasRole } = useSession();
  const { seccion } = useSearch({ from: "/admin" });
  if (loading) return <Skeleton />;
  if (!user || !hasRole(...STAFF_ROLES)) {
    return <div className="card mx-auto max-w-md text-center"><p>{user ? "Tu cuenta no tiene acceso al panel." : "Ingresa con una cuenta de administración."}</p><Link to={user ? "/inicio" : "/ingresar"} className="btn mt-3">{user ? "Ir a mi espacio" : "Ingresar"}</Link></div>;
  }
  const visible = ADMIN_TABS.filter((id) => hasRole(...TAB_INFO[id].roles));
  const tab = seccion && visible.includes(seccion) ? seccion : visible[0]!;
  const info = TAB_INFO[tab];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <span className="accent-bg flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg"><Icon name={info.icon} className="h-7 w-7" /></span>
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{info.label}</h1>
          <p className="text-sm text-stone-500">{info.subtitle}</p>
        </div>
      </div>
      {PANELS[tab]}
    </div>
  );
}
