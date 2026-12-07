import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useSession, STAFF_ROLES } from "../features/auth/useSession";
import { useAccount } from "../features/account/useAccount";
import { ChatWidget } from "../features/chat/ChatWidget";
import { Avatar } from "./ui/Avatar";
import { ThemeToggle } from "./ui/ThemeToggle";
import { Icon, type IconName } from "./ui/Icon";
import { RoleBadges } from "./ui/RoleBadge";
import { ROLE_INFO, mainRole } from "./roles";

type NavTarget = "/instituciones" | "/inicio" | "/convocatorias" | "/mentores" | "/mi-ruta" | "/avisos" | "/admin" | "/perfil" | "/ser-mentor";
interface Item { to: NavTarget; label: string; icon: IconName }

export function Layout() {
  const { user, hasRole, onlyStaff, logout } = useSession();
  const staff = hasRole(...STAFF_ROLES);
  const { account, displayName } = useAccount();
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  /** Dentro de /admin la interfaz es otra: sin menú público, sin chat y sin pie. */
  const adminMode = path.startsWith("/admin") && staff;
  useEffect(() => setOpen(false), [path]);
  const notes = useQuery({ queryKey: ["notifications"], queryFn: api.notifications, enabled: hasRole("joven") });
  const unread = notes.data?.items.filter((n) => !n.readAt).length ?? 0;

  const items: Item[] = adminMode
    ? []
    : [
        ...(user && !onlyStaff ? [{ to: "/inicio", label: "Mi espacio", icon: "home" } as const] : []),
        { to: "/convocatorias", label: "Convocatorias", icon: "calendar" },
        { to: "/instituciones", label: "Instituciones", icon: "building" },
        { to: "/mentores", label: "Mentores", icon: "users" },
        ...(hasRole("joven") ? [{ to: "/mi-ruta", label: "Mi ruta", icon: "route" } as const] : []),
        ...(hasRole("mentor") ? [{ to: "/ser-mentor", label: "Mi perfil de mentor", icon: "user" } as const] : []),
        ...(!user ? [{ to: "/ser-mentor", label: "Ser mentor", icon: "user" } as const] : []),
        ...(staff && !onlyStaff ? [{ to: "/admin", label: "Gestión", icon: "shield" } as const] : []),
      ];
  const links = items.map((i) => (
    <Link key={i.to} to={i.to} className="nav-link" activeProps={{ className: "active" }}>
      <Icon name={i.icon} className="h-4 w-4" /> {i.label}
    </Link>
  ));
  const menuLinks: Item[] = [
    ...(staff ? [{ to: "/admin", label: "Panel de administración", icon: "shield" } as const] : []),
    { to: "/perfil", label: "Mi perfil", icon: "user" },
    ...(hasRole("joven") ? [{ to: "/avisos", label: "Mis avisos", icon: "bell" } as const] : []),
  ];

  return (
    <div className="flex min-h-screen flex-col">
      {onlyStaff && !adminMode && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-indigo-700 px-4 py-2 text-center text-sm text-white">
          <span>Estás viendo el <strong>sitio público</strong>, como lo ve un visitante.</span>
          <Link to="/admin" className="rounded-lg bg-white/20 px-3 py-1 font-bold hover:bg-white/30">Volver al panel</Link>
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur dark:bg-[#1c1a19]/95">
        {user && <div className={`h-1 bg-gradient-to-r ${ROLE_INFO[mainRole(user.roles)].band}`} />}
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold text-clay">
            <img src="/favicon.svg" alt="" className="h-8 w-8 shrink-0" />
            <span className={adminMode ? "sr-only sm:not-sr-only" : ""}>Chaski</span>
          </Link>
          {adminMode && <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-indigo-800">Administración</span>}
          <nav className="ml-4 hidden items-center gap-1 lg:flex">{links}</nav>
          <div className="ml-auto flex items-center gap-2">
            {adminMode && <Link to="/" className="btn-ghost hidden sm:inline-flex">Ver sitio público</Link>}
            <ThemeToggle />
            {!user && <Link to="/ingresar" className="btn-ghost">Ingresar</Link>}
            {!user && <Link to="/ingresar" search={{ modo: "crear" }} className="btn hidden sm:inline-flex">Crear cuenta</Link>}
            {hasRole("joven") && (
              <Link to="/avisos" className="relative rounded-full p-2 text-stone-600 hover:bg-stone-100" aria-label={`Mis avisos: ${unread} sin leer`}>
                <Icon name="bell" />
                {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
              </Link>
            )}
            <button
              className={`flex cursor-pointer items-center gap-2 rounded-full border border-stone-200 p-1 px-2 hover:bg-stone-100 ${user ? "" : "lg:hidden"}`}
              aria-expanded={open}
              aria-label="Menú"
              onClick={() => setOpen((o) => !o)}
            >
              {user && <Avatar src={account?.avatarUrl} name={displayName} size="sm" />}
              <Icon name={open ? "close" : "menu"} />
            </button>
          </div>
        </div>
        {open && (
          <div className="absolute right-3 top-full mt-2 w-72 rounded-2xl border border-stone-200 bg-white p-2 shadow-xl">
            {user && (
              <div className="border-b border-stone-100 p-2 pb-3">
                <p className="truncate font-bold">{displayName}</p>
                <p className="mb-2 truncate text-xs text-stone-500">{user.email}</p>
                <RoleBadges roles={user.roles} />
              </div>
            )}
            <nav className="flex flex-col py-1 lg:hidden">{links}</nav>
            {adminMode && <Link to="/" className="nav-link sm:hidden">Ver sitio público</Link>}
            {user && (
              <div className="flex flex-col pt-1">
                {menuLinks.map((i) => (
                  <Link key={i.to} to={i.to} className="nav-link"><Icon name={i.icon} className="h-4 w-4" /> {i.label}</Link>
                ))}
                <button className="nav-link cursor-pointer text-red-700" onClick={() => { setOpen(false); void logout(); }}>
                  <Icon name="logout" className="h-4 w-4" /> Salir
                </button>
              </div>
            )}
          </div>
        )}
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      {!adminMode && (
      <footer className="border-t border-stone-200 bg-[#1c1917] pb-24 pt-10 text-sm text-stone-400">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-[2fr_1fr_1fr]">
          <div>
            <p className="text-lg font-extrabold text-white">Chaski</p>
            <p className="mt-2 max-w-xs">Hecho para los jóvenes de Chilcas, La Mar, Ayacucho, que quieren seguir estudiando. Gratis.</p>
          </div>
          <nav aria-label="Explorar" className="flex flex-col gap-2">
            <p className="font-bold text-white">Explorar</p>
            <Link to="/convocatorias" className="hover:text-white">Convocatorias y becas</Link>
            <Link to="/instituciones" className="hover:text-white">Instituciones</Link>
            <Link to="/mentores" className="hover:text-white">Mentores</Link>
          </nav>
          <nav aria-label="Tu cuenta" className="flex flex-col gap-2">
            <p className="font-bold text-white">Tu cuenta</p>
            {user ? <Link to="/perfil" className="hover:text-white">Mi perfil</Link> : <Link to="/ingresar" className="hover:text-white">Ingresar</Link>}
          </nav>
        </div>
        <p className="mx-auto mt-8 max-w-6xl border-t border-white/10 px-4 pt-4 text-xs">Verifica siempre cada dato en su fuente oficial.</p>
      </footer>
      )}
      {!adminMode && !onlyStaff && <ChatWidget />}
    </div>
  );
}
