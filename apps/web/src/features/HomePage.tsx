import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { OpportunityKind } from "@chaski/contracts";
import { api } from "../api/client";
import { Andes } from "../shared/ui/Andes";
import { Avatar } from "../shared/ui/Avatar";
import { Carousel } from "../shared/ui/Carousel";
import { useUploadPhotos } from "./admin/useUploadPhotos";
import { Icon, type IconName } from "../shared/ui/Icon";
import { Reveal } from "../shared/ui/Reveal";
import { closingLabel, formatDate } from "../shared/dates";
import { OpportunityCard } from "./catalog/CatalogPages";
import { useSession } from "./auth/useSession";

const DREAMS = ["enfermería", "ingeniería", "educación", "agronomía", "un oficio", "lo que sueñas"];
const still = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useCycle(length: number, ms: number) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (length < 2 || still()) return;
    const timer = setInterval(() => setI((n) => (n + 1) % length), ms);
    return () => clearInterval(timer);
  }, [length, ms]);
  return [length ? i % length : 0, setI] as const;
}

function Dream() {
  const [i] = useCycle(DREAMS.length, 2200);
  return <span key={i} className="rise inline-block text-amber-300">{DREAMS[i]}</span>;
}

/** Accesos directos del administrador sobre la portada. */
function CoverTools() {
  const upload = useUploadPhotos();
  return (
    <div className="absolute bottom-24 left-4 z-20 flex flex-wrap gap-2 sm:left-8">
      <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-ink shadow-xl hover:bg-amber-50">
        <Icon name="camera" className="h-4 w-4" /> {upload.isPending ? "Subiendo…" : "Subir fotos reales"}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={upload.isPending} onChange={(e) => { const files = [...(e.target.files ?? [])]; if (files.length) upload.mutate(files); e.target.value = ""; }} />
      </label>
      <Link to="/admin" search={{ seccion: "portada" }} className="rounded-xl bg-black/50 px-4 py-2.5 text-sm font-bold text-white backdrop-blur hover:bg-black/70">Ordenar carrusel</Link>
    </div>
  );
}

const DOORS: { kind: OpportunityKind; title: string; text: string; icon: IconName; color: string }[] = [
  { kind: "beca", title: "Becas", text: "Estudia con apoyo económico", icon: "book", color: "from-amber-500 to-orange-600" },
  { kind: "admision", title: "Admisión", text: "Exámenes e inscripciones", icon: "calendar", color: "from-sky-500 to-indigo-600" },
  { kind: "curso", title: "Cursos", text: "Prepárate y aprende algo nuevo", icon: "route", color: "from-emerald-500 to-teal-700" },
];

const STEPS = [
  { title: "Crea tu cuenta", text: "Con tu correo y una contraseña. Sin pagar nada." },
  { title: "Cuéntanos de ti", text: "Qué te gusta y cuánto puedes gastar. Armamos tu ruta." },
  { title: "Sigue lo que te interesa", text: "Te avisamos al correo antes de que cierre." },
];

const FAQ = [
  ["¿Tengo que pagar?", "No. Chaski es gratis. Algunos cursos o exámenes sí tienen costo, y lo indicamos en cada convocatoria."],
  ["¿Cómo sé que la información es verdadera?", "Cada convocatoria muestra su fuente oficial y la fecha en que fue verificada."],
  ["Soy menor de edad, ¿puedo usarlo?", "Sí. Para escribirle a un mentor necesitas que tu padre, madre o tutor lo autorice desde su correo."],
  ["¿Y si olvido mi contraseña?", "En la pantalla de ingreso pide una nueva: te llega un código a tu correo."],
];

export function HomePage() {
  const { user, hasRole, onlyStaff } = useSession();
  const list = useQuery({ queryKey: ["opportunities", "home"], queryFn: () => api.opportunities({}) });
  const mentors = useQuery({ queryKey: ["mentors"], queryFn: api.mentors });
  const institutions = useQuery({ queryKey: ["institutions"], queryFn: api.institutions });
  const photos = useQuery({ queryKey: ["site-photos"], queryFn: api.sitePhotos });
  const open = list.data?.items ?? [];
  const next = open.find((o) => o.closesAt);

  const numbers = [
    { value: list.data?.total, label: "convocatorias abiertas", to: "/convocatorias" as const },
    { value: institutions.data?.total, label: "instituciones", to: "/instituciones" as const },
    { value: mentors.data?.total, label: "mentores", to: "/mentores" as const },
  ].filter((n) => !!n.value);

  return (
    <div className="space-y-20">
      {/* Portada a todo el ancho de la pantalla. */}
      <section className="relative left-1/2 -mt-8 flex min-h-[34rem] w-screen -translate-x-1/2 items-center overflow-hidden text-white sm:min-h-[40rem]">
        {photos.data?.items.length ? <Carousel photos={photos.data.items} /> : <Andes className="absolute inset-0 h-full w-full" />}
        {hasRole("admin") && <CoverTools />}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-black/10" />
        <div className="pointer-events-none relative z-10 mx-auto grid w-full max-w-6xl [&_a]:pointer-events-auto items-center gap-10 px-4 pb-24 pt-12 lg:grid-cols-[3fr_2fr]">
          <div>
            <p className="rise inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm font-semibold backdrop-blur">
              <span className="h-2 w-2 rounded-full bg-amber-300" /> Chilcas · La Mar · Ayacucho
            </p>
            <h1 className="rise mt-5 text-4xl font-extrabold leading-[1.08] drop-shadow-lg sm:text-7xl" style={{ animationDelay: "0.1s" }}>
              Tu camino para estudiar <br /><Dream />
            </h1>
            <p className="rise mt-5 max-w-lg text-lg text-white/90 sm:text-xl" style={{ animationDelay: "0.2s" }}>Becas, admisión y paisanos que te orientan. Información verificada y gratis.</p>
            <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "0.3s" }}>
              {onlyStaff ? (
                <Link to="/admin" className="rounded-2xl bg-amber-400 px-7 py-4 font-extrabold text-amber-950 transition hover:scale-105">Ir al panel</Link>
              ) : user ? (
                <Link to="/inicio" className="pulse-ring rounded-2xl bg-amber-400 px-7 py-4 font-extrabold text-amber-950 transition hover:scale-105">Ir a mi espacio</Link>
              ) : (
                <>
                  <Link to="/ingresar" search={{ modo: "crear" }} className="pulse-ring rounded-2xl bg-amber-400 px-7 py-4 font-extrabold text-amber-950 transition hover:scale-105">Crear mi cuenta gratis</Link>
                  <Link to="/ingresar" className="rounded-2xl border-2 border-white/60 px-7 py-4 font-bold backdrop-blur transition hover:bg-white/15">Ya tengo cuenta</Link>
                </>
              )}
            </div>
          </div>
          {next?.closesAt && (
            <div className="bob hidden sm:block">
              <Link to="/convocatorias/$id" params={{ id: next.id }} className="block rounded-3xl border border-white/25 bg-white/15 p-6 shadow-2xl backdrop-blur-xl transition hover:scale-[1.03] hover:bg-white/20">
                <span className="rounded-full bg-red-600 px-3 py-1 text-xs font-bold">{closingLabel(next.closesAt).text}</span>
                <p className="mt-3 text-xl font-extrabold">{next.title}</p>
                <p className="mt-1 text-sm text-white/80">Hasta el {formatDate(next.closesAt)}</p>
                <p className="mt-4 flex items-center gap-2 text-sm font-bold text-amber-300">Ver detalles <Icon name="arrow" className="h-4 w-4" /></p>
              </Link>
            </div>
          )}
        </div>
      </section>

      {numbers.length > 0 && (
        <section className="relative z-10 !-mt-14 flex justify-center">
          <div className="card flex flex-wrap justify-center gap-x-12 gap-y-4 rounded-3xl px-10 py-6 shadow-2xl">
            {numbers.map((n) => (
              <Link key={n.label} to={n.to} className="text-center">
                <span className="block text-4xl font-extrabold text-clay">{n.value}</span>
                <span className="text-sm font-semibold text-stone-600">{n.label}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="text-center text-3xl font-extrabold sm:text-4xl">¿Qué estás buscando?</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
            <h2 className="text-3xl font-extrabold">Abiertas ahora</h2>
            <Link to="/convocatorias" className="text-sm font-bold text-clay hover:underline">Ver todas →</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{open.slice(0, 3).map((o) => <OpportunityCard key={o.id} o={o} />)}</div>
        </Reveal>
      )}

      {(photos.data?.items.length ?? 0) > 1 && (
        <Reveal>
          <h2 className="text-center text-3xl font-extrabold">Nuestra tierra</h2>
          <div className="mt-6 grid auto-rows-48 grid-cols-2 gap-3 md:grid-cols-4">
            {photos.data!.items.map((p, i) => (
              <figure key={p.id} className={`group relative overflow-hidden rounded-3xl ${i === 0 ? "col-span-2 row-span-2" : ""}`}>
                <img src={p.url} alt={p.caption ?? "Chilcas"} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                {p.caption && <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-3 pt-8 text-sm font-semibold text-white">{p.caption}</figcaption>}
              </figure>
            ))}
          </div>
        </Reveal>
      )}

      <section>
        <h2 className="text-center text-3xl font-extrabold">Así de fácil</h2>
        <ol className="mt-10 grid gap-8 sm:grid-cols-3">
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
        <section className="rounded-3xl bg-gradient-to-br from-emerald-50 to-teal-100 p-8 text-center dark:from-emerald-950 dark:to-teal-950">
          <h2 className="text-3xl font-extrabold text-emerald-950 dark:text-emerald-50">Aprende de tus paisanos</h2>
          {mentors.data && mentors.data.items.length > 0 ? (
            <div className="mt-6 flex flex-wrap justify-center gap-6">
              {mentors.data.items.slice(0, 5).map((m, i) => (
                <Link key={m.id} to="/mentores/$id" params={{ id: m.id }} className="bob block w-28" style={{ animationDelay: `${i * -0.9}s` }}>
                  <Avatar src={m.photoUrl} name={m.displayName} size="lg" className="mx-auto ring-4 ring-white" />
                  <p className="mt-2 truncate font-bold">{m.displayName}</p>
                  <p className="truncate text-xs text-emerald-800 dark:text-emerald-300">{m.career}</p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="mx-auto mt-3 max-w-md text-emerald-900 dark:text-emerald-200">¿Ya estudias o terminaste una carrera? Sé la primera persona en orientar a los chicos de Chilcas.</p>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {!!mentors.data?.items.length && <Link to="/mentores" className="inline-flex rounded-2xl bg-emerald-700 px-6 py-3 font-bold text-white transition hover:scale-105 hover:bg-emerald-800">Conocer a los mentores</Link>}
            {!onlyStaff && <Link to="/ser-mentor" className="inline-flex rounded-2xl border-2 border-emerald-700 px-6 py-3 font-bold text-emerald-900 transition hover:scale-105 dark:text-emerald-100">Quiero ser mentor</Link>}
          </div>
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

      {!user && (
        <Reveal>
          <section className="living-gradient rounded-[2rem] bg-gradient-to-br from-clay-dark via-clay to-orange-600 px-6 py-14 text-center text-white">
            <h2 className="text-3xl font-extrabold sm:text-4xl">Tu futuro no tiene que esperar</h2>
            <p className="mx-auto mt-3 max-w-md text-amber-50">Crea tu cuenta en un minuto y recibe avisos antes de que se cierre tu oportunidad.</p>
            <Link to="/ingresar" search={{ modo: "crear" }} className="mt-7 inline-flex rounded-2xl bg-amber-300 px-8 py-4 font-extrabold text-amber-950 transition hover:scale-105">Empezar ahora</Link>
          </section>
        </Reveal>
      )}
    </div>
  );
}
