import { useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Avatar } from "../../shared/ui/Avatar";
import { Banner } from "../../shared/ui/Banner";
import { Reveal } from "../../shared/ui/Reveal";
import { api } from "../../api/client";
import { useSession } from "../auth/useSession";
import { SITUATION_LABEL } from "./situation";

export function MentorList() {
  const { onlyStaff } = useSession();
  const list = useQuery({ queryKey: ["mentors"], queryFn: api.mentors });
  const [q, setQ] = useState("");
  const plain = (v: string) => v.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const items = list.data?.items.filter((m) => plain(`${m.displayName} ${m.career} ${m.institution} ${m.city} ${m.helpsWith.join(" ")}`).includes(plain(q))) ?? [];
  return (
    <div>
      <Banner tone="emerald" title="Mentores de Chilcas" subtitle="Paisanos que ya recorrieron el camino y quieren ayudarte.">
        {!onlyStaff && <Link to="/ser-mentor" className="inline-flex rounded-2xl bg-[#fff] px-5 py-3 font-bold text-emerald-800 transition hover:scale-105">Quiero ser mentor</Link>}
      </Banner>
      {(list.data?.items.length ?? 0) > 0 && (
        <input className="input mt-5 max-w-sm" aria-label="Buscar mentor" placeholder="Buscar por carrera, institución o ciudad" value={q} onChange={(e) => setQ(e.target.value)} />
      )}
      {q && items.length === 0 && <p className="mt-6 text-stone-500">Ningún mentor coincide con "{q}".</p>}
      {list.data?.items.length === 0 && (
        <p className="mt-6 rounded-xl bg-amber-50 p-4 text-stone-600">Todavía no hay mentores publicados. ¿Quieres ser el primero?</p>
      )}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((m, i) => (
          <Reveal key={m.id} delay={(i % 3) * 90} className="grid">
          <Link to="/mentores/$id" params={{ id: m.id }} className="card-link flex flex-col items-center text-center">
            <Avatar src={m.photoUrl} name={m.displayName} size="lg" className="ring-4 ring-emerald-100" />
            <h3 className="mt-3 text-lg font-bold">{m.displayName}</h3>
            <p className="text-sm font-semibold text-emerald-800">{m.career}</p>
            <p className="text-xs text-stone-500">{m.institution} · {m.city}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-1">{m.helpsWith.slice(0, 3).map((h) => <span key={h} className="chip">{h}</span>)}</div>
          </Link>
          </Reveal>
        ))}
      </div>
    </div>
  );
}

function ReportForm({ mentorId }: { mentorId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const send = useMutation({ mutationFn: api.report });
  if (send.isSuccess) return <p className="text-sm text-green-700">Reporte enviado. El equipo lo revisará.</p>;
  if (!open) return <button className="text-sm text-stone-500 underline" onClick={() => setOpen(true)}>Reportar a este mentor</button>;
  return (
    <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); send.mutate({ mentorId, reason }); }}>
      <textarea className="input" required minLength={10} maxLength={1000} placeholder="Cuéntanos qué pasó" value={reason} onChange={(e) => setReason(e.target.value)} />
      {send.isError && <p className="text-sm text-red-700">{send.error.message}</p>}
      <button className="btn" disabled={send.isPending}>Enviar reporte</button>
    </form>
  );
}

export function MentorDetail() {
  const { id } = useParams({ from: "/mentores/$id" });
  const { user, hasRole, onlyStaff } = useSession();
  const { data: m, isLoading, isError } = useQuery({ queryKey: ["mentor", id, user?.id], queryFn: () => api.mentor(id) });
  if (isLoading) return <p className="text-stone-500">Cargando…</p>;
  if (isError || !m) return <p className="text-red-700">No encontramos este mentor.</p>;

  const facts: [string, string | null][] = [
    ["Situación", m.situation && SITUATION_LABEL[m.situation]],
    ["Colegio", m.highSchool && `${m.highSchool}${m.graduationYear ? ` (${m.graduationYear})` : ""}`],
    ["Ciudad actual", m.city],
    ["Horarios", m.schedule],
    ["Idiomas", m.languages.join(", ") || null],
  ];

  return (
    <article className="card mx-auto max-w-3xl sm:p-8">
      <Link to="/mentores" className="text-sm text-clay underline">← Volver</Link>
      <header className="mt-3 flex items-center gap-4">
        <Avatar src={m.photoUrl} name={m.displayName} size="lg" />
        <div>
          <h1 className="text-2xl font-extrabold">{m.displayName}</h1>
          <p className="text-stone-600">{m.career} · {m.institution}</p>
        </div>
      </header>
      <div className="mt-4 flex flex-wrap gap-2">{m.helpsWith.map((h) => <span key={h} className="chip">{h}</span>)}</div>
      <h2 className="mt-5 font-bold">Mi historia</h2>
      <p className="whitespace-pre-line text-stone-700">{m.story}</p>
      {m.realCosts && (<><h2 className="mt-5 font-bold">Cuánto cuesta de verdad</h2><p className="whitespace-pre-line text-stone-700">{m.realCosts}</p></>)}
      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        {facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-stone-500">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
      </dl>
      <div className="mt-6 space-y-3 border-t border-stone-200 pt-4">
        {onlyStaff || (user && !hasRole("joven")) ? (
          <p className="rounded-xl bg-stone-100 p-3 text-sm">El botón de WhatsApp aparece solo para estudiantes autorizados.</p>
        ) : m.whatsappUrl ? (
          <a className="inline-flex rounded-xl bg-green-600 px-5 py-3 font-bold text-white hover:bg-green-700" href={m.whatsappUrl} target="_blank" rel="noreferrer">
            Escribir por WhatsApp
          </a>
        ) : (
          <p className="rounded-xl bg-amber-50 p-3 text-sm">
            {m.contactBlockedReason ?? "Este perfil aún no está publicado."}{" "}
            <Link to={user ? "/mi-ruta" : "/ingresar"} className="text-clay underline">{user ? "Ir a mi perfil" : "Ingresar"}</Link>
          </p>
        )}
        {hasRole("joven") && <ReportForm mentorId={m.id} />}
      </div>
    </article>
  );
}
