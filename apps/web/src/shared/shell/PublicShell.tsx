import { Logo } from "../ui/Logo";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { useSession } from "../../features/auth/useSession";
import { useAccount } from "../../features/account/useAccount";
import { Avatar } from "../ui/Avatar";
import { Icon, type IconName } from "../ui/Icon";
import { ThemeToggle } from "../ui/ThemeToggle";
import { SearchButton } from "./SearchButton";

const LINKS: { to: "/" | "/cursos" | "/convocatorias" | "/instituciones" | "/mentores" | "/ser-mentor"; label: string; icon: IconName }[] = [
  { to: "/", label: "Inicio", icon: "home" },
  { to: "/convocatorias", label: "Convocatorias", icon: "calendar" },
  { to: "/cursos", label: "Cursos", icon: "cap" },
  { to: "/instituciones", label: "Instituciones", icon: "building" },
  { to: "/mentores", label: "Mentores", icon: "users" },
  { to: "/ser-mentor", label: "Ser mentor", icon: "user" },
];

/** Sitio público: barra superior y pie. */
export function PublicShell({ children }: { children: ReactNode }) {
  const { user, onlyStaff } = useSession();
  const { account, displayName } = useAccount();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  const links = LINKS.filter((l) => !(user && l.to === "/ser-mentor")).map((l) => (
    <Link key={l.to} to={l.to} className="nav-link" activeOptions={{ exact: l.to === "/" }} activeProps={{ className: "active" }}>
      <Icon name={l.icon} className="h-4 w-4 lg:hidden" /> {l.label}
    </Link>
  ));

  return (
    <div className="flex min-h-screen flex-col">
      {onlyStaff && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-[#5240c4] px-4 py-2 text-center text-sm text-white">
          <span>Estás viendo el <strong>sitio público</strong>, como lo ve un visitante.</span>
          <Link to="/admin" className="rounded-lg bg-white/20 px-3 py-1 font-semibold hover:bg-white/30">Volver al panel</Link>
        </div>
      )}
      <header className="sticky top-0 z-30 border-b border-stone-200/70 bg-(--surface)/90 backdrop-blur-lg">
        <div className="mx-auto flex max-w-6xl items-center gap-2 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-xl font-bold text-ink">
            <Logo /> Chaski
          </Link>
          <nav className="mx-auto hidden items-center gap-1 lg:flex">{links}</nav>
          <div className="ml-auto flex items-center gap-1.5 lg:ml-0">
            <SearchButton />
            <ThemeToggle />
            {!user && <Link to="/ingresar" className="btn-ghost hidden sm:inline-flex">Ingresar</Link>}
            {!user && <Link to="/ingresar" search={{ modo: "crear" }} className="btn hidden sm:inline-flex">Crear cuenta</Link>}
            {user && (
              <Link to={onlyStaff ? "/admin" : "/inicio"} className="btn hidden sm:inline-flex">
                <Icon name="arrow" className="h-4 w-4" /> {onlyStaff ? "Ir al panel" : "Mi espacio"}
              </Link>
            )}
            {user && <Link to="/perfil" aria-label="Mi perfil"><Avatar src={account?.avatarUrl} name={displayName} size="sm" /></Link>}
            <button type="button" className="cursor-pointer rounded-xl border border-stone-200 p-2 lg:hidden" aria-expanded={open} aria-label="Menú" onClick={() => setOpen((v) => !v)}>
              <Icon name={open ? "close" : "menu"} />
            </button>
          </div>
        </div>
        {open && (
          <nav className="flex flex-col gap-1 border-t border-stone-200 bg-(--surface) p-3 lg:hidden">
            {links}
            {!user && <Link to="/ingresar" className="btn-ghost mt-2">Ingresar</Link>}
            {!user && <Link to="/ingresar" search={{ modo: "crear" }} className="btn">Crear cuenta</Link>}
            {user && <Link to={onlyStaff ? "/admin" : "/inicio"} className="btn mt-2">{onlyStaff ? "Ir al panel" : "Mi espacio"}</Link>}
          </nav>
        )}
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="bg-night pb-24 pt-12 text-sm text-slate-400">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-[2fr_1fr_1fr]">
          <div>
            <p className="flex items-center gap-2 text-lg font-bold text-white"><Logo className="h-8 w-8" /> Chaski</p>
            <p className="mt-3 max-w-xs">Hecho para los jóvenes de Chilcas, La Mar, Ayacucho, que quieren seguir estudiando. Gratis.</p>
          </div>
          <nav aria-label="Explorar" className="flex flex-col gap-2">
            <p className="font-semibold text-white">Explorar</p>
            <Link to="/convocatorias" className="hover:text-white">Convocatorias y becas</Link>
            <Link to="/cursos" className="hover:text-white">Cursos y servicios</Link>
            <Link to="/instituciones" className="hover:text-white">Instituciones</Link>
            <Link to="/mentores" className="hover:text-white">Mentores</Link>
          </nav>
          <nav aria-label="Tu cuenta" className="flex flex-col gap-2">
            <p className="font-semibold text-white">Tu cuenta</p>
            {user ? <Link to="/perfil" className="hover:text-white">Mi perfil</Link> : <Link to="/ingresar" className="hover:text-white">Ingresar</Link>}
            {!user && <Link to="/ser-mentor" className="hover:text-white">Quiero ser mentor</Link>}
          </nav>
        </div>
        <p className="mx-auto mt-10 max-w-6xl border-t border-white/10 px-4 pt-5 text-xs">Verifica siempre cada dato en su fuente oficial.</p>
      </footer>
    </div>
  );
}
