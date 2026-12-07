import { useEffect, useState } from "react";
import { MentorCard } from "./mentors/MentorCard";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { OpportunityKind } from "@chaski/contracts";
import { api } from "../api/client";
import { Andes } from "../shared/ui/Andes";
import { Carousel } from "../shared/ui/Carousel";
import { useUploadPhotos } from "./admin/useUploadPhotos";
import { Icon, type IconName } from "../shared/ui/Icon";
import { Reveal } from "../shared/ui/Reveal";
import { closingLabel, formatDate } from "../shared/dates";
import { SectionTitle } from "../shared/ui/SectionTitle";
import { StatCard, type Tone } from "../shared/ui/StatCard";
import { OpportunityCard } from "./catalog/CatalogPages";
import { Announcements } from "./site/Announcements";
import { useSession } from "./auth/useSession";
import { Gallery } from "./site/Gallery";
import { CourseCard } from "./courses/CourseCard";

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
    <div className="absolute left-4 top-4 z-20 flex flex-wrap gap-2 sm:left-8">
      <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-ink shadow-xl hover:bg-amber-50">
        <Icon name="camera" className="h-4 w-4" /> {upload.isPending ? "Subiendo…" : "Subir foto de portada"}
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

const ROLES: { role: "estudiante" | "mentor" | "publico"; icon: IconName; title: string; text: string; points: string[] }[] = [
  { role: "estudiante", icon: "book", title: "Soy estudiante", text: "Estoy en el colegio o ya lo terminé", points: ["Mi ruta según lo que me gusta", "Avisos antes de cada cierre", "Contacto con mentores"] },
  { role: "mentor", icon: "users", title: "Quiero orientar", text: "Ya estudio una carrera o la terminé", points: ["Mi perfil con mi historia", "Los chicos me escriben por WhatsApp", "Pauso cuando no pueda"] },
  { role: "publico", icon: "globe", title: "Solo quiero mirar", text: "Familias, profesores y curiosos", points: ["Becas y admisión verificadas", "Institutos y universidades", "Sin crear cuenta"] },
];

export function HomePage() {
  const { user, hasRole, onlyStaff } = useSession();
  const list = useQuery({ queryKey: ["opportunities", "home"], queryFn: () => api.opportunities({}) });
  const mentors = useQuery({ queryKey: ["mentors"], queryFn: api.mentors });
  const institutions = useQuery({ queryKey: ["institutions"], queryFn: api.institutions });
  const photos = useQuery({ queryKey: ["site-photos"], queryFn: api.sitePhotos });
  const posts = useQuery({ queryKey: ["site-posts"], queryFn: api.sitePosts });
  const courses = useQuery({ queryKey: ["courses"], queryFn: api.courses });
  const gallery = useQuery({ queryKey: ["gallery"], queryFn: api.gallery });
  // El listado ya llega con los destacados primero.
  const offers = courses.data?.items.filter((c) => c.kind !== "servicio") ?? [];
  const services = courses.data?.items.filter((c) => c.kind === "servicio") ?? [];
  const land = gallery.data?.items ?? [];
  const faq = posts.data?.items.filter((p) => p.kind === "faq") ?? [];
  const open = list.data?.items ?? [];
  const closing = open.filter((o) => o.closesAt).slice(0, 3);

  const numbers: { value: number | undefined; label: string; icon: IconName; tone: Tone; to: "/convocatorias" | "/instituciones" | "/mentores" }[] = [
    { value: list.data?.total, label: "Convocatorias abiertas", icon: "calendar", tone: "naranja", to: "/convocatorias" },
    { value: institutions.data?.total, label: "Instituciones", icon: "building", tone: "azul", to: "/instituciones" },
    { value: mentors.data?.total, label: "Mentores", icon: "users", tone: "verde", to: "/mentores" },
  ];

  return (
    <div className="space-y-24">
      {/* Portada a todo el ancho de la pantalla. */}
      <section className="relative left-1/2 -mt-8 w-screen -translate-x-1/2 overflow-hidden bg-night text-white">
        {photos.data?.items.length ? <Carousel photos={photos.data.items} controls="bottom-6" caption="right-4 top-4 sm:right-8" /> : <Andes className="absolute inset-0 h-full w-full opacity-50" />}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-night/85 via-night/60 to-night/90" />
        {hasRole("admin") && <CoverTools />}
        <div className="pointer-events-none relative z-10 mx-auto max-w-5xl px-4 pb-24 pt-20 text-center sm:pt-24 [&_a]:pointer-events-auto">
          <p className="rise font-script text-3xl text-amber-300">Chilcas · La Mar · Ayacucho</p>
          <h1 className="rise mt-2 text-4xl font-bold uppercase leading-[1.1] tracking-tight drop-shadow-lg sm:text-6xl" style={{ animationDelay: "0.1s" }}>
            Tu camino para estudiar <br /><Dream />
          </h1>
          <p className="rise mx-auto mt-5 max-w-xl text-lg text-white/85" style={{ animationDelay: "0.2s" }}>Becas, admisión y paisanos que te orientan. Información verificada y gratis.</p>
          <div className="rise mt-8 flex flex-wrap justify-center gap-3" style={{ animationDelay: "0.3s" }}>
            {onlyStaff ? (
              <Link to="/admin" className="rounded-xl bg-amber-400 px-7 py-3.5 font-semibold text-amber-950 transition hover:-translate-y-1">Ir al panel</Link>
            ) : user ? (
              <Link to="/inicio" className="pulse-ring rounded-xl bg-amber-400 px-7 py-3.5 font-semibold text-amber-950 transition hover:-translate-y-1">Ir a mi espacio</Link>
            ) : (
              <>
                <Link to="/ingresar" search={{ modo: "crear" }} className="pulse-ring rounded-xl bg-amber-400 px-7 py-3.5 font-semibold text-amber-950 transition hover:-translate-y-1">Crear mi cuenta gratis</Link>
                <Link to="/ingresar" className="rounded-xl border border-white/50 px-7 py-3.5 font-semibold backdrop-blur transition hover:bg-white/15">Ya tengo cuenta</Link>
              </>
            )}
          </div>
          {closing.length > 0 && (
            <ul className="mt-14 grid gap-4 text-left sm:grid-cols-3">
              {closing.map((o, i) => (
                <li key={o.id} className={`bob ${i > 0 ? "hidden sm:block" : ""}`} style={{ animationDelay: `${i * -1.4}s` }}>
                  <Link to="/convocatorias/$id" params={{ id: o.id }} className="block h-full rounded-2xl bg-[#fff] p-5 text-[#1f2544] shadow-2xl transition hover:-translate-y-1">
                    <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">{closingLabel(o.closesAt!).text}</span>
                    <span className="mt-3 line-clamp-2 block font-semibold">{o.title}</span>
                    <span className="mt-1 block text-xs text-slate-500">Hasta el {formatDate(o.closesAt!)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="!-mt-14 space-y-6">
        <div className="relative z-10 grid gap-4 sm:grid-cols-3">
          {numbers.map((n) => (
            <Link key={n.label} to={n.to} className="transition hover:-translate-y-1">
              <StatCard icon={n.icon} tone={n.tone} value={n.value ?? "–"} label={n.label} />
            </Link>
          ))}
        </div>
        <Announcements />
      </div>

      {!user && (
        <section>
          <SectionTitle eyebrow="Para cada quien" title="¿Cómo vas a" accent="usar Chaski?" />
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {ROLES.map((r, i) => (
              <Reveal key={r.role} delay={i * 120}>
                <article data-role={r.role} className="card flex h-full flex-col overflow-hidden p-0">
                  <div className="accent-bg p-5 text-white">
                    <Icon name={r.icon} className="h-9 w-9" />
                    <h3 className="mt-3 text-xl font-bold">{r.title}</h3>
                    <p className="text-sm text-white/85">{r.text}</p>
                  </div>
                  <ul className="flex-1 space-y-2 p-5 text-sm">
                    {r.points.map((p) => (
                      <li key={p} className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 text-clay" /> {p}</li>
                    ))}
                  </ul>
                  <div className="p-5 pt-0">
                    {r.role === "publico" ? (
                      <Link to="/convocatorias" className="btn w-full">Ver convocatorias</Link>
                    ) : (
                      <Link to="/ingresar" search={{ modo: "crear", ...(r.role === "mentor" ? { como: "mentor" as const } : {}) }} className="btn w-full">Crear mi cuenta</Link>
                    )}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      <section>
        <SectionTitle eyebrow="Explora" title="¿Qué estás" accent="buscando?" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DOORS.map((d, i) => (
            <Reveal key={d.kind} delay={i * 90}>
              <Link {...(d.kind === "curso" ? { to: "/cursos" as const } : { to: "/convocatorias" as const, search: { tipo: d.kind } })} className={`group relative block h-full overflow-hidden rounded-3xl bg-gradient-to-br ${d.color} p-6 text-white shadow-lg transition hover:-translate-y-2 hover:shadow-2xl`}>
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

      {(offers.length > 0 || hasRole("admin")) && (
        <Reveal>
          <SectionTitle eyebrow="Aprende con nosotros" title="Cursos y talleres para" accent="prepararte" />
          {offers.length > 0 ? (
            <>
              <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{offers.slice(0, 3).map((c) => <CourseCard key={c.id} course={c} />)}</div>
              <p className="mt-6 text-center"><Link to="/cursos" className="btn">Ver toda la oferta <Icon name="arrow" className="h-4 w-4" /></Link></p>
            </>
          ) : (
            <p className="mt-6 text-center"><Link to="/admin" search={{ seccion: "cursos" }} className="btn">Publicar el primer curso</Link></p>
          )}
        </Reveal>
      )}

      {services.length > 0 && (
        <Reveal>
          <SectionTitle eyebrow="También te ayudamos" title="Nuestros" accent="servicios" />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{services.slice(0, 6).map((c) => <CourseCard key={c.id} course={c} />)}</div>
        </Reveal>
      )}

      {open.length > 0 && (
        <Reveal>
          <SectionTitle eyebrow="No se te pase la fecha" title="Convocatorias" accent="abiertas ahora" />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{open.slice(0, 6).map((o) => <OpportunityCard key={o.id} o={o} />)}</div>
          <p className="mt-6 text-center"><Link to="/convocatorias" className="btn-ghost">Ver todas las convocatorias <Icon name="arrow" className="h-4 w-4" /></Link></p>
        </Reveal>
      )}

      {(land.length > 0 || hasRole("admin")) && (
        <Reveal>
          <SectionTitle eyebrow="Chilcas" title="Nuestra" accent="tierra" />
          {land.length > 0 && <div className="mt-6"><Gallery items={land} /></div>}
          {hasRole("admin") && (
            <p className="mt-6 text-center"><Link to="/admin" search={{ seccion: "galeria" }} className="btn-ghost"><Icon name="camera" className="h-4 w-4" /> Subir fotos y videos del distrito</Link></p>
          )}
        </Reveal>
      )}

      <section>
        <SectionTitle eyebrow="Tres pasos" title="Así de" accent="fácil" />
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
            // El listado ya llega con los destacados primero.
            <div className="mx-auto mt-6 flex flex-wrap justify-center gap-4">
              {mentors.data.items.slice(0, 3).map((m) => <div key={m.id} className="w-full max-w-72"><MentorCard m={m} /></div>)}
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

      {faq.length > 0 && (
        <Reveal>
          <section className="mx-auto max-w-3xl">
            <SectionTitle eyebrow="Dudas comunes" title="Preguntas que" accent="todos hacen" />
            <div className="mt-8 space-y-3">
              {faq.map((p) => (
                <details key={p.id} className="card group p-0">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold">
                    {p.title}<span aria-hidden="true" className="text-2xl text-clay transition group-open:rotate-45">+</span>
                  </summary>
                  <p className="whitespace-pre-line px-4 pb-4 text-stone-600">{p.body}</p>
                </details>
              ))}
            </div>
          </section>
        </Reveal>
      )}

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
