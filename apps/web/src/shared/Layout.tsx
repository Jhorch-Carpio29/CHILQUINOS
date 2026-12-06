import { useEffect, useState } from "react";
import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useSession, STAFF_ROLES } from "../features/auth/useSession";
import { useAccount } from "../features/account/useAccount";
import { ChatWidget } from "../features/chat/ChatWidget";
import { Avatar } from "./ui/Avatar";
import { Icon, type IconName } from "./ui/Icon";
import { RoleBadges } from "./ui/RoleBadge";
import { ROLE_INFO, mainRole } from "./roles";

type NavTarget = "/inicio" | "/convocatorias" | "/mentores" | "/mi-ruta" | "/avisos" | "/admin" | "/perfil" | "/ser-mentor";
interface Item { to: NavTarget; label: string; icon: IconName }

export function Layout() {
  const { user, hasRole, logout } = useSession();
  const { account, displayName } = useAccount();
  const [open, setOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => setOpen(false), [path]);

  const items: Item[] = [
    ...(user ? [{ to: "/inicio", label: "Mi espacio", icon: "home" } as const] : []),
    { to: "/convocatorias", label: "Convocatorias", icon: "calendar" },
    { to: "/mentores", label: "Mentores", icon: "users" },
    ...(hasRole("joven") ? [{ to: "/mi-ruta", label: "Mi ruta", icon: "route" } as const] : []),
    ...(hasRole(...STAFF_ROLES) ? [{ to: "/admin", label: "Gestión", icon: "shield" } as const] : []),
  ];
  const links = items.map((i) => (
    <Link key={i.to} to={i.to} className="nav-link" activeProps={{ className: "active" }}>
      <Icon name={i.icon} className="h-4 w-4" /> {i.label}
    </Link>
  ));
  const menuLinks: Item[] = [
    { to: "/perfil", label: "Mi perfil", icon: "user" },
    { to: "/avisos", label: "Mis avisos", icon: "bell" },
    { to: "/ser-mentor", label: "Perfil de mentor", icon: "users" },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 backdrop-blur">
        {user && <div className={`h-1 bg-gradient-to-r ${ROLE_INFO[mainRole(user.roles)].band}`} />}
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5">
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold text-clay">
            <img src="/favicon.svg" alt="" className="h-8 w-8" /> Chaski
          </Link>
          <nav className="ml-4 hidden items-center gap-1 lg:flex">{links}</nav>
          <div className="ml-auto flex items-center gap-2">
            {!user && <Link to="/ingresar" className="btn">Ingresar</Link>}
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
      <footer className="border-t border-stone-200 bg-white py-8 pb-24 text-center text-sm text-stone-500">
        <strong className="text-clay">Chaski</strong> · Hecho para los jóvenes de Chilcas, La Mar, Ayacucho
      </footer>
      <ChatWidget />
    </div>
  );
}
