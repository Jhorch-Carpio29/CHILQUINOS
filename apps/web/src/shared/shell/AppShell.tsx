import { Logo } from "../ui/Logo";
import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Link, useRouterState } from "@tanstack/react-router";
import { STAFF_ROLES, useSession } from "../../features/auth/useSession";
import { useAccount } from "../../features/account/useAccount";
import { ADMIN_TABS, TAB_INFO, type AdminTab } from "../../features/admin/tabs";
import { AREA_INFO, type Area } from "../area";
import { Avatar } from "../ui/Avatar";
import { Icon, type IconName } from "../ui/Icon";
import { ThemeToggle } from "../ui/ThemeToggle";
import { Bell, useUnread } from "./Bell";
import { SearchButton } from "./SearchButton";

type Target = "/mensajes" | "/cursos" | "/inicio" | "/mi-ruta" | "/avisos" | "/ser-mentor" | "/convocatorias" | "/instituciones" | "/mentores" | "/perfil" | "/admin" | "/";
interface Item { to: Target; label: string; icon: IconName; tab?: AdminTab; badge?: number }
interface Group { title: string; items: Item[] }

const TITLES: Record<string, string> = {
  "/mensajes": "Mensajes", "/inicio": "Inicio", "/mi-ruta": "Mi ruta", "/avisos": "Mis avisos", "/ser-mentor": "Mi perfil de mentor",
  "/cursos": "Cursos y talleres", "/convocatorias": "Convocatorias", "/instituciones": "Instituciones", "/mentores": "Mentores", "/perfil": "Mi cuenta",
};

function useGroups(area: Area): Group[] {
  const { hasRole } = useSession();
  const unread = useUnread();
  const inbox = useQuery({ queryKey: ["inbox"], queryFn: api.inbox, enabled: hasRole("joven", "mentor", "admin", "moderador"), refetchInterval: 30_000 }).data;
  if (area === "admin") {
    const visible = ADMIN_TABS.filter((id) => hasRole(...TAB_INFO[id].roles));
    const groups = ([...new Set(visible.map((id) => TAB_INFO[id].group))]).map((title) => ({
      title,
      items: visible.filter((id) => TAB_INFO[id].group === title).map((id): Item => ({ to: "/admin", tab: id, label: TAB_INFO[id].label, icon: TAB_INFO[id].icon, badge: id === "mensajes" ? inbox?.questions : undefined })),
    }));
    const personal: Item[] = [
      ...(hasRole("joven", "mentor") ? [{ to: "/inicio", label: "Mi espacio personal", icon: "home" } as const] : []),
      { to: "/perfil", label: "Mi cuenta", icon: "user" },
      { to: "/", label: "Ver sitio público", icon: "globe" },
    ];
    return [...groups, { title: "Mi cuenta", items: personal }];
  }
  return [
    {
      title: "Mi espacio",
      items: [
        { to: "/inicio", label: "Inicio", icon: "home" },
        ...(hasRole("joven", "mentor") ? [{ to: "/mensajes", label: "Mensajes", icon: "chat", badge: (inbox?.unread ?? 0) + (inbox?.questions ?? 0) } as const] : []),
        ...(hasRole("joven") ? [{ to: "/mi-ruta", label: "Mi ruta", icon: "route" } as const, { to: "/avisos", label: "Mis avisos", icon: "bell", badge: unread } as const] : []),
        ...(hasRole("mentor") ? [{ to: "/ser-mentor", label: "Mi perfil de mentor", icon: "users" } as const] : []),
      ],
    },
    {
      title: "Explorar",
      items: [
        { to: "/cursos", label: "Cursos y talleres", icon: "cap" },
        { to: "/convocatorias", label: "Convocatorias", icon: "calendar" },
        { to: "/instituciones", label: "Instituciones", icon: "building" },
        { to: "/mentores", label: "Mentores", icon: "users" },
      ],
    },
    {
      title: "Cuenta",
      items: [
        { to: "/perfil", label: "Mi cuenta", icon: "user" },
        ...(hasRole(...STAFF_ROLES) ? [{ to: "/admin", label: "Administración", icon: "shield" } as const] : []),
        { to: "/", label: "Ver sitio público", icon: "globe" },
      ],
    },
  ];
}

/** Áreas con sesión: menú lateral con el color y el nombre del área. */
export function AppShell({ area, children }: { area: Area; children: ReactNode }) {
  const { user, hasRole, logout } = useSession();
  const { account, displayName } = useAccount();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const search = useRouterState({ select: (s) => s.location.search as { seccion?: AdminTab } });
  const [open, setOpen] = useState(false);
  const groups = useGroups(area);
  const info = AREA_INFO[area];
  const currentTab = path === "/admin" ? (search.seccion ?? ADMIN_TABS.find((id) => hasRole(...TAB_INFO[id].roles))) : undefined;
  const title = currentTab ? TAB_INFO[currentTab].label : (TITLES[path] ?? (path.startsWith("/mentores/") ? "Mentor" : path.startsWith("/cursos/") ? "Curso" : path.startsWith("/convocatorias/") ? "Convocatoria" : "Chaski"));
  useEffect(() => setOpen(false), [path, search.seccion]);

  const item = (i: Item) => {
    const active = i.tab ? i.tab === currentTab : path === i.to || (i.to !== "/" && path.startsWith(`${i.to}/`));
    return (
      <Link
        key={i.tab ?? i.to}
        to={i.to}
        search={i.tab ? { seccion: i.tab } : {}}
        aria-current={active ? "page" : undefined}
        className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${active ? "bg-clay-soft font-semibold text-clay" : "font-medium text-stone-600 hover:translate-x-0.5 hover:bg-stone-100 hover:text-ink"}`}
      >
        <Icon name={i.icon} className="h-[1.15rem] w-[1.15rem]" />
        <span className="min-w-0 flex-1 truncate">{i.label}</span>
        {!!i.badge && <span className="rounded-full bg-red-600 px-2 text-[11px] font-bold text-white">{i.badge}</span>}
        {active && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-clay" />}
      </Link>
    );
  };

  return (
    <div className="min-h-screen lg:pl-72">
      {open && <button type="button" aria-label="Cerrar menú" className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-stone-200/70 bg-(--surface) transition-transform lg:visible lg:translate-x-0 ${open ? "translate-x-0" : "invisible -translate-x-full"}`}>
        <div className="flex items-center justify-between px-5 py-4">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold"><Logo /> Chaski</Link>
          <button type="button" aria-label="Cerrar menú" className="cursor-pointer p-1 text-stone-500 lg:hidden" onClick={() => setOpen(false)}><Icon name="close" /></button>
        </div>
        <div className="accent-bg mx-4 rounded-2xl p-4 text-white shadow-lg">
          <p className="flex items-center gap-2 text-sm font-bold"><Icon name={info.icon} className="h-5 w-5" /> {info.label}</p>
          <p className="mt-0.5 text-xs text-white/80">{info.hint}</p>
        </div>
        <nav aria-label="Menú del área" className="mt-2 flex-1 overflow-y-auto px-3 pb-4">
          {groups.map((g) => (
            <div key={g.title}>
              <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-widest text-stone-400">{g.title}</p>
              <div className="space-y-0.5">{g.items.map(item)}</div>
            </div>
          ))}
        </nav>
        <div className="border-t border-stone-200/70 p-3">
          <div className="flex items-center gap-3 px-2">
            <Avatar src={account?.avatarUrl} name={displayName} size="sm" />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{displayName}</span>
              <span className="block truncate text-xs text-stone-500">{user?.email}</span>
            </span>
            <button type="button" aria-label="Salir" title="Salir" className="cursor-pointer rounded-xl p-2 text-red-700 hover:bg-red-50" onClick={() => void logout()}><Icon name="logout" /></button>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-(--surface)/90 backdrop-blur-lg">
        <div aria-hidden="true" className="accent-bg h-1" />
        <div className="flex items-center gap-2 px-4 py-2.5 lg:px-8">
          <button type="button" className="cursor-pointer rounded-xl border border-stone-200 p-2 lg:hidden" aria-expanded={open} aria-label="Abrir menú" onClick={() => setOpen(true)}><Icon name="menu" /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-semibold uppercase tracking-widest text-clay">{info.label}</p>
            <p className="truncate font-semibold leading-tight">{title}</p>
          </div>
          <SearchButton />
          <ThemeToggle />
          <Bell />
          <Link to="/perfil" aria-label="Mi cuenta" className="hidden sm:block"><Avatar src={account?.avatarUrl} name={displayName} size="sm" /></Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 pb-28 lg:px-8">{children}</main>
    </div>
  );
}
