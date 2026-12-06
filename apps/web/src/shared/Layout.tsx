import { Link, Outlet } from "@tanstack/react-router";
import { useSession, STAFF_ROLES } from "../features/auth/useSession";
import { ChatWidget } from "../features/chat/ChatWidget";

export function Layout() {
  const { user, hasRole, logout } = useSession();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-sand/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold text-clay">
            <img src="/favicon.svg" alt="" className="h-8 w-8" /> Chaski
          </Link>
          <nav className="flex flex-wrap items-center justify-end gap-1 text-sm font-medium sm:gap-2">
            <Link to="/convocatorias" className="rounded-lg px-3 py-2 hover:bg-amber-100">Convocatorias</Link>
            <Link to="/mentores" className="rounded-lg px-3 py-2 hover:bg-amber-100">Mentores</Link>
            {user && (
              <>
                <Link to="/mi-ruta" className="rounded-lg px-3 py-2 hover:bg-amber-100">Mi ruta</Link>
                <Link to="/avisos" className="rounded-lg px-3 py-2 hover:bg-amber-100">Avisos</Link>
              </>
            )}
            {hasRole(...STAFF_ROLES) && (
              <Link to="/admin" className="rounded-lg px-3 py-2 text-clay hover:bg-amber-100">Panel</Link>
            )}
            {user ? (
              <button className="btn-ghost" onClick={logout}>Salir</button>
            ) : (
              <Link to="/ingresar" className="btn">Ingresar</Link>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
        <Outlet />
      </main>
      <footer className="border-t border-stone-200 py-6 text-center text-sm text-stone-500">
        Chaski · Hecho para los jóvenes de Chilcas, La Mar, Ayacucho
      </footer>
      <ChatWidget />
    </div>
  );
}
