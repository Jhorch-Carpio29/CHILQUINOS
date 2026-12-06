import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { OpportunityKind } from "@chaski/contracts";
import { api } from "../api/client";
import { Avatar } from "../shared/ui/Avatar";
import { Bubbles } from "../shared/ui/Bubbles";
import { Icon, type IconName } from "../shared/ui/Icon";
import { Reveal } from "../shared/ui/Reveal";
import { closingLabel, formatDate } from "../shared/dates";
import { OpportunityCard } from "./catalog/CatalogPages";
import { useSession } from "./auth/useSession";

const DREAMS = ["enfermería", "ingeniería", "educación", "agronomía", "un oficio", "lo que sueñas"];

function Dream() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setI((n) => (n + 1) % DREAMS.length), 2200);
    return () => clearInterval(timer);
  }, []);
  return <span key={i} className="rise inline-block text-amber-300">{DREAMS[i]}</span>;
}

const DOORS: { kind: OpportunityKind; title: string; text: string; icon: IconName; color: string }[] = [
  { kind: "beca", title: "Becas", text: "Estudia con apoyo económico", icon: "book", color: "from-amber-500 to-orange-600" },
  { kind: "admision", title: "Admisión", text: "Exámenes e inscripciones", icon: "calendar", color: "from-sky-500 to-indigo-600" },
  { kind: "curso", title: "Cursos", text: "Prepárate y aprende algo nuevo", icon: "route", color: "from-emerald-500 to-teal-700" },
];

const STEPS = [
  { title: "Crea tu cuenta", text: "Solo con tu correo. Sin contraseñas y sin pagar nada." },
  { title: "Cuéntanos de ti", text: "Qué te gusta y cuánto puedes gastar. Armamos tu ruta." },
  { title: "Sigue lo que te interesa", text: "Te avisamos al correo antes de que cierre." },
];

const FAQ = [
  ["¿Tengo que pagar?", "No. Chaski es gratis. Algunos cursos o exámenes sí tienen costo, y lo indicamos en cada convocatoria."],
  ["¿Cómo sé que la información es verdadera?", "Cada convocatoria muestra su fuente oficial y la fecha en que fue verificada."],
  ["Soy menor de edad, ¿puedo usarlo?", "Sí. Para escribirle a un mentor necesitas que tu padre, madre o tutor lo autorice desde su correo."],
  ["¿Me pedirá el código cada vez?", "No. Solo la primera vez en cada celular o computadora; después entras directo."],
];

export function HomePage() {
  const { user } = useSession();
  const list = useQuery({ queryKey: ["opportunities", "home"], queryFn: () => api.opportunities({}) });
  const mentors = useQuery({ queryKey: ["mentors"], queryFn: api.mentors });
  const open = list.data?.items ?? [];
  const next = open.find((o) => o.closesAt);
  const start = user ? "/inicio" : "/ingresar";

  return (
    <div className="space-y-16">
      <section className="living-gradient relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-clay-dark via-clay to-orange-600 px-6 pb-28 pt-12 text-white sm:px-12 sm:pt-16">
        <Bubbles />
        <svg viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full">
          <path fill="rgb(255 255 255 / 0.12)" d="M0 200V120L180 40l140 90L520 10l210 130 170-100 160 90 140-60v130z" />
          <path fill="var(--color-sand)" d="M0 200v-40l220-60 180 70 230-90 250 100 180-70 140 50v40z" />
        </svg>
        <div className="relative grid items-center gap-10 lg:grid-cols-[3fr_2fr]">
          <div>
            <p className="rise inline-block rounded-full bg-white/15 px-4 py-1 text-sm font-semibold">Chilcas · La Mar · Ayacucho</p>
            <h1 className="rise mt-4 text-4xl font-extrabold leading-tight sm:text-6xl" style={{ animationDelay: "0.1s" }}>
              Tu camino para estudiar <br /><Dream />
            </h1>
            <p className="rise mt-4 max-w-lg text-lg text-amber-50" style={{ animationDelay: "0.2s" }}>Becas, admisión y paisanos que te orientan. Información verificada y gratis.</p>
            <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "0.3s" }}>
              <Link to={start} className="pulse-ring rounded-2xl bg-white px-6 py-3.5 font-extrabold text-clay transition hover:scale-105">{user ? "Ir a mi espacio" : "Empezar gratis"}</Link>
              <Link to="/convocatorias" className="rounded-2xl border-2 border-white/50 px-6 py-3.5 font-bold transition hover:bg-white/10">Ver convocatorias</Link>
            </div>
          </div>
          {next?.closesAt && (
            <div className="bob">
              <Link to="/convocatorias/$id" params={{ id: next.id }} className="block rounded-3xl bg-white p-6 text-ink shadow-2xl transition hover:scale-[1.03]">
                <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700">{closingLabel(next.closesAt).text}</span>
                <p className="mt-3 text-lg font-extrabold">{next.title}</p>
                <p className="mt-1 text-sm text-stone-500">Hasta el {formatDate(next.closesAt)}</p>
                <p className="mt-4 flex items-center gap-2 text-sm font-bold text-clay">Ver detalles <Icon name="arrow" className="h-4 w-4" /></p>
              </Link>
            </div>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-center text-3xl font-extrabold">¿Qué estás buscando?</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DOORS.map((d, i) => (
            <Reveal key={d.kind} delay={i * 90}>
              <Link to="/convocatorias" search={{ tipo: d.kind }} className={`group relative block h-full overflow-hidden rounded-3xl bg-gradient-to-br ${d.color} p-6 text-white shadow-lg transition hover:-translate-y-2 hover:shadow-2xl`}>
                <span className="bubble -right-6 -top-6 h-24 w-24 bg-white/20" />
                <Icon name={d.icon} className="h-10 w-10 transition group-hover:scale-125 group-hover:-rotate-6" />
                <h3 className="mt-4 text-xl font-extrabold">{d.title}</h3>
                <p className="text-sm text-white/85">{d.text}</p>
              </Link>
            </Reveal>
          ))}
          <Reveal delay={270}>
            <Link to="/mentores" className="group relative block h-full overflow-hidden rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-700 p-6 text-white shadow-lg transition hover:-translate-y-2 hover:shadow-2xl">
              <span className="bubble -right-6 -top-6 h-24 w-24 bg-white/20" />
              <Icon name="users" className="h-10 w-10 transition group-hover:scale-125 group-hover:-rotate-6" />
              <h3 className="mt-4 text-xl font-extrabold">Mentores</h3>
              <p className="text-sm text-white/85">Paisanos que ya lo lograron</p>
            </Link>
          </Reveal>
        </div>
      </section>

      {open.length > 0 && (
        <Reveal>
          <div className="mb-5 flex items-end justify-between gap-3">
            <h2 className="text-3xl font-extrabold">Abiertas ahora <span className="ml-1 rounded-full bg-clay-soft px-3 py-1 align-middle text-base text-clay">{open.length}</span></h2>
            <Link to="/convocatorias" className="text-sm font-bold text-clay hover:underline">Ver todas →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{open.slice(0, 3).map((o) => <OpportunityCard key={o.id} o={o} />)}</div>
        </Reveal>
      )}

      <section>
        <h2 className="text-center text-3xl font-extrabold">Así de fácil</h2>
        <ol className="mt-8 grid gap-6 sm:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <Reveal delay={i * 150} className="card h-full text-center">
                <span className="mx-auto -mt-10 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-sun to-clay text-xl font-extrabold text-white ring-8 ring-sand">{i + 1}</span>
                <h3 className="mt-3 text-lg font-bold">{s.title}</h3>
                <p className="mt-1 text-sm text-stone-600">{s.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </section>

      <Reveal>
        <section className="rounded-3xl bg-gradient-to-br from-emerald-50 to-teal-100 p-8 text-center">
          <h2 className="text-3xl font-extrabold text-emerald-950">Aprende de tus paisanos</h2>
          {mentors.data && mentors.data.items.length > 0 ? (
            <div className="mt-6 flex flex-wrap justify-center gap-6">
              {mentors.data.items.slice(0, 5).map((m, i) => (
                <Link key={m.id} to="/mentores/$id" params={{ id: m.id }} className="bob block w-28" style={{ animationDelay: `${i * -0.9}s` }}>
                  <Avatar src={m.photoUrl} name={m.displayName} size="lg" className="mx-auto ring-4 ring-white" />
                  <p className="mt-2 truncate font-bold">{m.displayName}</p>
                  <p className="truncate text-xs text-emerald-800">{m.career}</p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mx-auto mt-3 max-w-md text-emerald-900">¿Ya estudias o terminaste una carrera? Sé la primera persona en orientar a los chicos de Chilcas.</p>
          )}
          <Link to={mentors.data?.items.length ? "/mentores" : "/ser-mentor"} className="mt-6 inline-flex rounded-2xl bg-emerald-700 px-6 py-3 font-bold text-white transition hover:scale-105 hover:bg-emerald-800">
            {mentors.data?.items.length ? "Conocer a los mentores" : "Quiero ser mentor"}
          </Link>
        </section>
      </Reveal>

      <Reveal>
        <section className="mx-auto max-w-3xl">
          <h2 className="text-center text-3xl font-extrabold">Preguntas que todos hacen</h2>
          <div className="mt-6 space-y-3">
            {FAQ.map(([q, a]) => (
              <details key={q} className="card group p-0">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-bold">
                  {q}<span aria-hidden="true" className="text-2xl text-clay transition group-open:rotate-45">+</span>
                </summary>
                <p className="px-4 pb-4 text-stone-600">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </Reveal>
    </div>
  );
}
