import { useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { MENTOR_SITUATIONS, type Mentor } from "@chaski/contracts";
import { Avatar } from "../../shared/ui/Avatar";
import { Banner } from "../../shared/ui/Banner";
import { Icon, type IconName } from "../../shared/ui/Icon";
import { Reveal } from "../../shared/ui/Reveal";
import { Skeleton } from "../../shared/ui/Skeleton";
import { api } from "../../api/client";
import { useSession } from "../auth/useSession";
import { MentorCard } from "./MentorCard";
import { SITUATION_LABEL } from "./situation";
import { useShare } from "./useShare";
import { Achievements, Experiences } from "./Trajectory";
import { DOCUMENT_LABEL } from "./labels";

const plain = (v: string) => v.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const unique = (values: string[]) => [...new Map(values.filter(Boolean).map((v) => [plain(v.trim()), v.trim()])).values()].sort((a, b) => a.localeCompare(b));

export function MentorList() {
  const { onlyStaff } = useSession();
  const list = useQuery({ queryKey: ["mentors"], queryFn: api.mentors, refetchOnWindowFocus: true });
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("");
  const [city, setCity] = useState("");
  const [situation, setSituation] = useState("");
  const all = list.data?.items ?? [];
  const topics = unique(all.flatMap((m) => m.helpsWith)).slice(0, 12);
  const cities = unique(all.map((m) => m.city));
  const items = all.filter(
    (m) =>
      plain(`${m.displayName} ${m.career} ${m.institution} ${m.city} ${m.helpsWith.join(" ")}`).includes(plain(q)) &&
      (!topic || m.helpsWith.some((h) => plain(h) === plain(topic))) &&
      (!city || plain(m.city) === plain(city)) &&
      (!situation || m.situation === situation),
  );
  const filtering = !!(q || topic || city || situation);
  const clear = () => { setQ(""); setTopic(""); setCity(""); setSituation(""); };

  return (
    <div className="space-y-6">
      <Banner tone="emerald" title="Mentores de Chilcas" subtitle="Paisanos que ya recorrieron el camino y quieren ayudarte.">
        {!onlyStaff && <Link to="/ser-mentor" className="inline-flex rounded-2xl bg-[#fff] px-5 py-3 font-bold text-emerald-800 transition hover:scale-105">Quiero ser mentor</Link>}
      </Banner>

      {list.isLoading && <Skeleton />}
      {all.length > 0 && (
        <section className="card" aria-label="Filtros">
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
            <input className="input mt-0" aria-label="Buscar mentor" placeholder="Buscar por nombre, carrera o institución" value={q} onChange={(e) => setQ(e.target.value)} />
            <select className="input mt-0" aria-label="Ciudad" value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">Todas las ciudades</option>
              {cities.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select className="input mt-0" aria-label="Situación" value={situation} onChange={(e) => setSituation(e.target.value)}>
              <option value="">Cualquier situación</option>
              {MENTOR_SITUATIONS.map((s) => <option key={s} value={s}>{SITUATION_LABEL[s]}</option>)}
            </select>
          </div>
          {topics.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-stone-600">Ayudan con:</span>
              {topics.map((t) => (
                <button key={t} type="button" aria-pressed={topic === t} onClick={() => setTopic(topic === t ? "" : t)} className={`cursor-pointer rounded-full border px-3 py-1 text-sm transition ${topic === t ? "border-clay bg-clay font-semibold text-white" : "border-stone-300 hover:border-clay"}`}>
                  {t}
                </button>
              ))}
            </div>
          )}
          <p className="mt-3 text-sm text-stone-500" aria-live="polite">
            {items.length} de {all.length} {all.length === 1 ? "mentor" : "mentores"}
            {filtering && <button type="button" className="ml-3 cursor-pointer font-semibold text-clay underline" onClick={clear}>Quitar filtros</button>}
          </p>
        </section>
      )}
      {filtering && items.length === 0 && <p className="text-stone-500">Ningún mentor coincide con esos filtros.</p>}
      {list.data?.items.length === 0 && <p className="rounded-xl bg-amber-50 p-4">Todavía no hay mentores publicados. ¿Quieres ser el primero?</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((m, i) => <Reveal key={m.id} delay={(i % 3) * 90} className="grid"><MentorCard m={m} /></Reveal>)}
      </div>
    </div>
  );
}

function ReportForm({ mentorId }: { mentorId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const send = useMutation({ mutationFn: api.report });
  if (send.isSuccess) return <p className="text-sm text-green-700">Reporte enviado. El equipo lo revisará.</p>;
  if (!open) return <button className="cursor-pointer text-sm text-stone-500 underline" onClick={() => setOpen(true)}>Reportar a este mentor</button>;
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); send.mutate({ mentorId, reason }); }}>
      <textarea className="input" required minLength={10} maxLength={1000} aria-label="Motivo del reporte" placeholder="Cuéntanos qué pasó" value={reason} onChange={(e) => setReason(e.target.value)} />
      {send.isError && <p className="text-sm text-red-700">{send.error.message}</p>}
      <button className="btn" disabled={send.isPending}>Enviar reporte</button>
    </form>
  );
}

function Contact({ m }: { m: Mentor }) {
  const { user, hasRole, onlyStaff } = useSession();
  if (m.status !== "aprobado") return <p className="rounded-xl bg-amber-50 p-3 text-sm">Vista previa: este perfil todavía no está publicado.</p>;
  if (onlyStaff || (user && !hasRole("joven"))) return <p className="rounded-xl bg-stone-100 p-3 text-sm">El botón de WhatsApp aparece solo para estudiantes autorizados.</p>;
  if (m.whatsappUrl) {
    return (
      <a className="inline-flex w-full justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-bold text-white hover:bg-green-700" href={m.whatsappUrl} target="_blank" rel="noreferrer" onClick={() => void api.contactMentor(m.id).catch(() => {})}>
        <Icon name="chat" /> Escribir por WhatsApp
      </a>
    );
  }
  return (
    <p className="rounded-xl bg-amber-50 p-3 text-sm">
      {m.contactBlockedReason}{" "}
      <Link to={user ? "/mi-ruta" : "/ingresar"} className="text-clay underline">{user ? "Ir a mi perfil" : "Ingresar"}</Link>
    </p>
  );
}

const QUESTIONS = ["¿Cómo te preparaste para ingresar?", "¿Cuánto gastas al mes?", "¿Dónde vives y cómo conseguiste cuarto?", "¿Qué te habría gustado saber antes?"];

export function MentorDetail() {
  const { id } = useParams({ from: "/mentores/$id" });
  const { user, hasRole } = useSession();
  const share = useShare();
  const { data: m, isLoading, isError } = useQuery({ queryKey: ["mentor", id, user?.id], queryFn: () => api.mentor(id) });
  const others = useQuery({ queryKey: ["mentors"], queryFn: api.mentors });
  if (isLoading) return <Skeleton />;
  if (isError || !m) return <p className="text-red-700">No encontramos este mentor.</p>;

  const d = m.details;
  const education: [string, string | null][] = [
    ["Carrera", m.career],
    ["Institución", m.institution],
    ["Ciclo o año", d.cycle || null],
    ["Ingresó en", d.admissionYear ? String(d.admissionYear) : null],
    ["Modalidad de ingreso", d.admissionMode || null],
    ["Becas y apoyos", d.scholarships || null],
  ];
  // Solo se afirma lo que de verdad se comprobó.
  const trust = [
    m.status === "aprobado" && "Perfil revisado por el equipo de Chaski",
    m.verifiedStudies && "Estudios verificados con documentos",
    "Declaró ser mayor de edad",
  ].filter((x): x is string => !!x);
  const links = [["LinkedIn", d.linkedin], ["Portafolio", d.portfolio]].filter(([, url]) => url);

  const facts: [string, string | null, IconName][] = [
    ["Situación", m.situation && SITUATION_LABEL[m.situation], "book"],
    ["Colegio", m.highSchool && `${m.highSchool}${m.graduationYear ? ` (${m.graduationYear})` : ""}`, "building"],
    ["Ciudad actual", m.city, "globe"],
    ["Horarios", m.schedule, "calendar"],
    ["Idiomas", m.languages.join(", ") || null, "chat"],
  ];
  // Primero quienes comparten institución o algún tema.
  const similar = (others.data?.items ?? [])
    .filter((o) => o.id !== m.id)
    .map((o) => ({ o, score: Number(plain(o.institution) === plain(m.institution)) + o.helpsWith.filter((h) => m.helpsWith.some((x) => plain(x) === plain(h))).length }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return (
    <div data-role="mentor" className="mx-auto max-w-5xl space-y-6">
      <Link to="/mentores" className="text-sm font-semibold text-clay underline">← Todos los mentores</Link>
      <header className="card overflow-hidden p-0">
        <div className="accent-bg h-28" />
        <div className="flex flex-col items-start gap-4 px-6 pb-6 sm:flex-row sm:items-end">
          <Avatar src={m.photoUrl} name={m.displayName} size="lg" className="relative -mt-12 ring-4 ring-(--surface)" />
          <div className="min-w-0 sm:flex-1">
            <h1 className="mt-3 flex flex-wrap items-center gap-2 text-2xl font-extrabold">
              {m.displayName}
              {m.featured && <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-0.5 text-xs text-amber-950"><Icon name="star" className="h-3.5 w-3.5" /> Destacado</span>}
            </h1>
            <p className="font-semibold text-clay">{m.career}</p>
            <p className="text-sm text-stone-500">{m.institution} · {m.city}</p>
            {d.headline && <p className="mt-2 text-stone-700">{d.headline}</p>}
            {m.verifiedStudies && <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900"><Icon name="check" className="h-3.5 w-3.5" /> Estudios verificados</p>}
          </div>
          {m.status === "aprobado" && <button type="button" className="btn-ghost" onClick={() => void share(m.id)}><Icon name="share" className="h-4 w-4" /> Compartir</button>}
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <section className="card">
            <h2 className="text-lg font-bold">Mi historia</h2>
            <p className="mt-2 whitespace-pre-line text-stone-700">{m.story}</p>
            {d.motivation && (
              <>
                <h3 className="mt-4 font-bold">Por qué soy mentor</h3>
                <p className="mt-1 whitespace-pre-line text-stone-700">{d.motivation}</p>
              </>
            )}
          </section>
          <section className="card">
            <h2 className="text-lg font-bold">Formación</h2>
            <dl className="mt-3 grid gap-3 sm:grid-cols-2">
              {education.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-sm text-stone-500">{k}</dt><dd className="font-semibold break-words">{v}</dd></div>)}
            </dl>
          </section>
          {d.experiences.length > 0 && (
            <section className="card">
              <h2 className="mb-4 text-lg font-bold">Experiencia</h2>
              <Experiences items={d.experiences} />
            </section>
          )}
          {d.achievements.length > 0 && (
            <section className="card">
              <h2 className="mb-3 text-lg font-bold">Logros, becas y cursos</h2>
              <Achievements items={d.achievements} />
            </section>
          )}
          {m.realCosts && (
            <section className="card">
              <h2 className="text-lg font-bold">Cuánto cuesta de verdad</h2>
              <p className="mt-2 whitespace-pre-line text-stone-700">{m.realCosts}</p>
            </section>
          )}
          {m.helpsWith.length > 0 && (
            <section className="card">
              <h2 className="text-lg font-bold">Te puedo ayudar con</h2>
              <div className="mt-3 flex flex-wrap gap-2">{m.helpsWith.map((h) => <span key={h} className="chip">{h}</span>)}</div>
            </section>
          )}
          {d.skills.length > 0 && (
            <section className="card">
              <h2 className="text-lg font-bold">Habilidades</h2>
              <div className="mt-3 flex flex-wrap gap-2">{d.skills.map((h) => <span key={h} className="chip">{h}</span>)}</div>
            </section>
          )}
          {d.advice && (
            <section className="card">
              <h2 className="text-lg font-bold">Mi consejo para ti</h2>
              <p className="mt-2 whitespace-pre-line text-lg italic text-stone-700">“{d.advice}”</p>
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <section className="card space-y-3">
            <h2 className="font-bold">Contacto</h2>
            <Contact m={m} />
            {hasRole("joven") && <ReportForm mentorId={m.id} />}
          </section>
          <section className="card">
            <h2 className="flex items-center gap-2 font-bold"><Icon name="shield" className="h-5 w-5 text-clay" /> Confianza</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {trust.map((label) => <li key={label} className="flex items-start gap-2"><Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-clay" />{label}</li>)}
            </ul>
            {!m.verifiedStudies && <p className="mt-2 text-xs text-stone-500">Sus estudios todavía no han sido verificados con documentos.</p>}
          </section>
          <section className="card">
            <h2 className="font-bold">CV, documentos y enlaces</h2>
            {m.documents.length === 0 && links.length === 0 && (
              <p className="mt-2 text-sm text-stone-500">{m.whatsappUrl ? "Todavía no ha compartido documentos." : "Lo que haya compartido lo ven los estudiantes autorizados al ingresar."}</p>
            )}
            <ul className="mt-2 space-y-2">
              {m.documents.map((doc) => (
                <li key={doc.id}>
                  <a className="flex items-center gap-3 rounded-xl border border-stone-200 p-3 text-sm hover:border-clay" href={doc.url} target="_blank" rel="noreferrer">
                    <Icon name="book" className="h-5 w-5 shrink-0 text-clay" />
                    <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{doc.title}</span><span className="text-xs text-stone-500">{DOCUMENT_LABEL[doc.kind]}</span></span>
                    <Icon name="arrow" className="h-4 w-4 text-clay" />
                  </a>
                </li>
              ))}
              {links.map(([label, url]) => (
                <li key={label}><a className="inline-flex items-center gap-2 text-sm font-semibold text-clay underline" href={url} target="_blank" rel="noreferrer noopener"><Icon name="globe" className="h-4 w-4" /> {label}</a></li>
              ))}
            </ul>
          </section>
          <section className="card">
            <dl className="space-y-3 text-sm">
              {facts.filter(([, v]) => v).map(([k, v, icon]) => (
                <div key={k} className="flex gap-3">
                  <Icon name={icon} className="mt-0.5 h-5 w-5 text-clay" />
                  <div><dt className="text-stone-500">{k}</dt><dd className="font-semibold">{v}</dd></div>
                </div>
              ))}
            </dl>
          </section>
          <section className="card">
            <h2 className="font-bold">¿No sabes qué preguntar?</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-stone-600">{QUESTIONS.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        </aside>
      </div>

      {similar.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-bold">También pueden ayudarte</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{similar.map(({ o }) => <MentorCard key={o.id} m={o} />)}</div>
        </section>
      )}
    </div>
  );
}
