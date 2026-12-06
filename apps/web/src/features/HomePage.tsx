import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import { Icon, type IconName } from "../shared/ui/Icon";
import { OpportunityCard } from "./catalog/CatalogPages";
import { useSession } from "./auth/useSession";

const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "route", title: "Descubre tu ruta", text: "Carreras, institutos y becas según lo que te gusta y lo que puedes pagar." },
  { icon: "bell", title: "No pierdas fechas", text: "Sigue una convocatoria y te avisamos antes de que cierre." },
  { icon: "users", title: "Aprende de paisanos", text: "Mentores de Chilcas que ya lo lograron te cuentan cómo." },
];

export function HomePage() {
  const { user } = useSession();
  const list = useQuery({ queryKey: ["opportunities", "home"], queryFn: () => api.opportunities({}) });
  const latest = list.data?.items.slice(0, 3) ?? [];
  return (
    <div className="space-y-12">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-clay to-clay-dark px-6 py-14 text-white sm:px-12 sm:py-20">
        <svg viewBox="0 0 400 200" aria-hidden="true" className="pointer-events-none absolute -bottom-2 right-0 hidden h-56 w-auto text-white/10 md:block" fill="currentColor">
          <path d="M0 200 110 60l50 60 80-110 90 120 30-30 40 100z" />
        </svg>
        <p className="text-sm font-semibold uppercase tracking-widest text-amber-200">Chilcas · La Mar · Ayacucho</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl">Tu ruta para seguir estudiando empieza aquí</h1>
        <p className="mt-4 max-w-xl text-lg text-amber-50">Becas, admisión y mentores, con información verificada y gratis.</p>
        <div className="relative mt-8 flex flex-wrap gap-3">
          <Link to={user ? "/inicio" : "/ingresar"} className="rounded-xl bg-white px-5 py-3 font-bold text-clay hover:bg-amber-50">{user ? "Ir a mi espacio" : "Crear mi cuenta gratis"}</Link>
          <Link to="/convocatorias" className="rounded-xl border border-white/60 px-5 py-3 font-bold hover:bg-white/10">Ver convocatorias</Link>
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.title} className="card">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-clay-soft text-clay"><Icon name={s.icon} className="h-6 w-6" /></span>
            <h3 className="mt-3 font-bold">{s.title}</h3>
            <p className="mt-1 text-sm text-stone-600">{s.text}</p>
          </div>
        ))}
      </section>
      {latest.length > 0 && (
        <section>
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold">Convocatorias abiertas</h2>
            <Link to="/convocatorias" className="text-sm font-semibold text-clay hover:underline">Ver todas →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{latest.map((o) => <OpportunityCard key={o.id} o={o} />)}</div>
        </section>
      )}
    </div>
  );
}
