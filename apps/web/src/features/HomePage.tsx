import { Link } from "@tanstack/react-router";

const STEPS = [
  { icon: "🧭", title: "Descubre tu ruta", text: "Carreras, institutos y becas según lo que te gusta y lo que puedes pagar." },
  { icon: "⏰", title: "No pierdas fechas", text: "Sigue una convocatoria y te avisamos antes de que cierre." },
  { icon: "🤝", title: "Aprende de paisanos", text: "Mentores de Chilcas que ya lo lograron te cuentan cómo." },
];

export function HomePage() {
  return (
    <div>
      <section className="rounded-3xl bg-gradient-to-br from-clay to-clay-dark px-6 py-14 text-white sm:px-12">
        <p className="text-sm font-semibold uppercase tracking-widest text-amber-200">Chilcas · La Mar · Ayacucho</p>
        <h1 className="mt-3 max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl">Tu ruta para seguir estudiando empieza aquí</h1>
        <p className="mt-4 max-w-xl text-lg text-amber-50">Becas, admisión y mentores, con información verificada y gratis.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link to="/convocatorias" className="rounded-xl bg-white px-5 py-3 font-bold text-clay hover:bg-amber-50">Ver convocatorias</Link>
          <Link to="/mentores" className="rounded-xl border border-white/60 px-5 py-3 font-bold hover:bg-white/10">Conocer mentores</Link>
        </div>
      </section>
      <section className="mt-10 grid gap-4 sm:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.title} className="card"><div className="text-3xl">{s.icon}</div><h3 className="mt-2 font-bold">{s.title}</h3><p className="mt-1 text-sm text-stone-600">{s.text}</p></div>
        ))}
      </section>
    </div>
  );
}
