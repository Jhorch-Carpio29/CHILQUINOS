import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Mentor, Report } from "@chaski/contracts";
import { api, type AdminMentor } from "../../api/client";
import { Avatar } from "../../shared/ui/Avatar";
import { Icon } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { StatCard } from "../../shared/ui/StatCard";
import { useFeedback } from "../../shared/ui/feedback";
import { SITUATION_LABEL } from "../mentors/situation";
import { downloadCsv } from "./csv";
import { DocumentReviewList } from "./DocumentReviewList";
import { Achievements, Experiences } from "../mentors/Trajectory";

type Filter = Mentor["status"] | "todos";
const FILTERS: [Filter, string][] = [["todos", "Todos"], ["pendiente", "Por revisar"], ["aprobado", "Publicados"], ["pausado", "Pausados"], ["suspendido", "Suspendidos"]];
const STATUS: Record<Mentor["status"], { label: string; tone: string }> = {
  pendiente: { label: "Por revisar", tone: "bg-amber-100 text-amber-900" },
  aprobado: { label: "Publicado", tone: "bg-emerald-100 text-emerald-900" },
  pausado: { label: "Pausado", tone: "bg-stone-200 text-stone-800" },
  suspendido: { label: "Suspendido", tone: "bg-red-100 text-red-900" },
};
const plain = (v: string) => v.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function useModeration() {
  const qc = useQueryClient();
  const { toast } = useFeedback();
  // Todo lo que muestra mentores se actualiza a la vez: panel, sitio público, inicio y resumen.
  const refresh = () => {
    for (const key of ["admin-mentors", "mentors", "mentor", "my-mentor", "stats", "activity"]) void qc.invalidateQueries({ queryKey: [key] });
  };
  const done = (text: string) => () => { toast(text); refresh(); };
  const onError = (e: Error) => toast(e.message, "error");
  return {
    moderate: useMutation({ mutationFn: api.moderateMentor, onSuccess: done("Mentor actualizado. Se le avisó por correo."), onError }),
    feature: useMutation({ mutationFn: api.featureMentor, onSuccess: done("Destacados actualizados."), onError }),
    close: useMutation({ mutationFn: api.closeReport, onSuccess: done("Reporte atendido."), onError }),
  };
}

function MentorRow({ m, reports, actions }: { m: AdminMentor; reports: Report[]; actions: ReturnType<typeof useModeration> }) {
  const { confirm } = useFeedback();
  const [open, setOpen] = useState(m.status === "pendiente");
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const status = STATUS[m.status];
  const toCheck = m.files.filter((f) => f.status === "pendiente").length;
  const d = m.details;
  const busy = actions.moderate.isPending || actions.feature.isPending;

  const suspend = async () => {
    if (await confirm({ title: `¿Suspender a ${m.displayName}?`, text: "Su perfil deja de verse y nadie podrá contactarlo.", action: "Suspender", danger: true })) {
      actions.moderate.mutate({ id: m.id, status: "suspendido" });
    }
  };

  return (
    <li className="card">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar src={m.photoUrl} name={m.displayName} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-bold">
            {m.displayName}
            <span className={`rounded-full px-2.5 py-0.5 text-xs ${status.tone}`}>{status.label}</span>
            {m.featured && <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2 py-0.5 text-xs text-amber-950"><Icon name="star" className="h-3 w-3" /> Destacado</span>}
            {toCheck > 0 && <span className="rounded-full bg-violet-600 px-2 py-0.5 text-xs text-white">{toCheck} {toCheck === 1 ? "documento" : "documentos"} por verificar</span>}
            {reports.length > 0 && <span className="rounded-full bg-red-600 px-2 py-0.5 text-xs text-white">{reports.length} {reports.length === 1 ? "reporte" : "reportes"}</span>}
          </p>
          <p className="truncate text-sm text-stone-600">{m.career} · {m.institution} · {m.city}</p>
        </div>
        <p className="flex gap-4 text-sm text-stone-500">
          <span className="inline-flex items-center gap-1" title="Visitas"><Icon name="eye" className="h-4 w-4" /> {m.views}<span className="sr-only"> visitas</span></span>
          <span className="inline-flex items-center gap-1" title="Contactos"><Icon name="chat" className="h-4 w-4" /> {m.contacts}<span className="sr-only"> contactos</span></span>
        </p>
        <button type="button" className="btn-ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Cerrar" : "Revisar"}</button>
      </div>

      {open && (
        <div className="mt-4 space-y-4 border-t border-stone-200 pt-4 text-sm">
          {reports.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-red-50 p-3">
              <span className="min-w-0 flex-1"><strong>Reporte:</strong> {r.reason}</span>
              <button type="button" className="btn-ghost" onClick={() => actions.close.mutate(r.id)}>Marcar atendido</button>
            </div>
          ))}
          <dl className="grid gap-3 sm:grid-cols-3">
            {([
              ["Situación", m.situation ? SITUATION_LABEL[m.situation] : "—"],
              ["WhatsApp", m.whatsappNumber],
              ["Horarios", m.schedule || "—"],
              ["Colegio", m.highSchool || "—"],
              ["Idiomas", m.languages.join(", ") || "—"],
              ["Ayuda con", m.helpsWith.join(", ") || "—"],
              ["Ciclo o año", d.cycle || "—"],
              ["Ingreso", [d.admissionYear, d.admissionMode].filter(Boolean).join(" · ") || "—"],
              ["Becas", d.scholarships || "—"],
              ["Habilidades", d.skills.join(", ") || "—"],
              ["LinkedIn", d.linkedin || "—"],
              ["Portafolio", d.portfolio || "—"],
            ] as const).map(([k, v]) => <div key={k}><dt className="text-stone-500">{k}</dt><dd className="font-semibold break-words">{v}</dd></div>)}
          </dl>
          <div><p className="text-stone-500">Historia</p><p className="whitespace-pre-line">{m.story}</p></div>
          {m.realCosts && <div><p className="text-stone-500">Costos</p><p className="whitespace-pre-line">{m.realCosts}</p></div>}
          {([["Presentación", d.headline], ["Por qué es mentor", d.motivation], ["Consejo", d.advice]] as const)
            .filter(([, v]) => v)
            .map(([k, v]) => <div key={k}><p className="text-stone-500">{k}</p><p className="whitespace-pre-line">{v}</p></div>)}
          {d.experiences.length > 0 && <div><p className="mb-2 text-stone-500">Experiencia</p><Experiences items={d.experiences} /></div>}
          {d.achievements.length > 0 && <div><p className="mb-2 text-stone-500">Logros</p><Achievements items={d.achievements} /></div>}
          <DocumentReviewList files={m.files} />
          {m.reviewNote && <p className="rounded-xl bg-amber-50 p-3"><strong>Observación enviada:</strong> {m.reviewNote}</p>}

          {asking ? (
            <form
              className="space-y-2"
              onSubmit={(e) => { e.preventDefault(); actions.moderate.mutate({ id: m.id, status: "pendiente", note }, { onSuccess: () => { setAsking(false); setNote(""); } }); }}
            >
              <label className="label">¿Qué debe corregir? Se lo enviaremos por correo.
                <textarea className="input" required minLength={5} maxLength={500} autoFocus value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
              <div className="flex gap-2">
                <button className="btn" disabled={busy}>Enviar observación</button>
                <button type="button" className="btn-ghost" onClick={() => setAsking(false)}>Cancelar</button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-2">
              {m.status !== "aprobado" && <button type="button" className="btn" disabled={busy} onClick={() => actions.moderate.mutate({ id: m.id, status: "aprobado" })}><Icon name="check" className="h-4 w-4" /> {m.status === "suspendido" ? "Reactivar" : "Aprobar y publicar"}</button>}
              {m.status === "aprobado" && (
                <button type="button" className="btn" disabled={busy} onClick={() => actions.feature.mutate({ id: m.id, featured: !m.featured })}>
                  <Icon name="star" className="h-4 w-4" /> {m.featured ? "Quitar destacado" : "Destacar en el inicio"}
                </button>
              )}
              <button type="button" className="btn-ghost" disabled={busy} onClick={() => setAsking(true)}>Pedir cambios</button>
              <Link to="/mentores/$id" params={{ id: m.id }} className="btn-ghost"><Icon name="eye" className="h-4 w-4" /> Vista pública</Link>
              {m.status !== "suspendido" && <button type="button" className="btn-ghost text-red-700" disabled={busy} onClick={() => void suspend()}>Suspender</button>}
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export function MentorsAdmin() {
  // Se consulta cada 30 s: las postulaciones nuevas aparecen sin recargar.
  const data = useQuery({ queryKey: ["admin-mentors"], queryFn: api.adminMentors, refetchInterval: 30_000, refetchOnWindowFocus: true });
  const actions = useModeration();
  const [filter, setFilter] = useState<Filter>("todos");
  const [q, setQ] = useState("");
  if (data.isLoading) return <Skeleton />;
  if (data.isError) return <p className="text-red-700">{data.error.message}</p>;
  const all = data.data!.items;
  const reports = data.data!.reports;
  const count = (f: Filter) => (f === "todos" ? all.length : all.filter((m) => m.status === f).length);
  const items = all.filter((m) => (filter === "todos" || m.status === filter) && plain(`${m.displayName} ${m.career} ${m.institution} ${m.city}`).includes(plain(q)));

  const exportCsv = () =>
    downloadCsv("mentores.csv", [
      ["Nombre", "Estado", "Carrera", "Institución", "Ciudad", "WhatsApp", "Visitas", "Contactos", "Destacado"],
      ...all.map((m) => [m.displayName, STATUS[m.status].label, m.career, m.institution, m.city, m.whatsappNumber, String(m.views), String(m.contacts), m.featured ? "sí" : "no"]),
    ]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard tone="verde" icon="users" value={count("aprobado")} label="Publicados" />
        <StatCard tone="naranja" icon="shield" value={count("pendiente")} label="Por revisar" />
        <StatCard tone="azul" icon="chat" value={all.reduce((n, m) => n + m.contacts, 0)} label="Contactos logrados" />
        <StatCard tone="azul" icon="book" value={all.reduce((n, m) => n + m.files.filter((f) => f.status === "pendiente").length, 0)} label="Documentos por verificar" />
        <StatCard tone="rosa" icon="flag" value={reports.length} label="Reportes abiertos" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-1 rounded-2xl bg-stone-100 p-1">
          {FILTERS.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={`cursor-pointer rounded-xl px-3 py-1.5 text-sm font-semibold ${filter === value ? "bg-white text-clay shadow-sm" : "text-stone-600"}`}>
              {label} ({count(value)})
            </button>
          ))}
        </div>
        <input className="input mt-0 max-w-xs" aria-label="Buscar mentor" placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} />
        {all.length > 0 && <button type="button" className="btn-ghost ml-auto" onClick={exportCsv}>Descargar lista</button>}
      </div>

      {all.length === 0 && <p className="text-stone-500">Aún no hay postulaciones de mentores.</p>}
      {all.length > 0 && items.length === 0 && <p className="text-stone-500">No hay mentores en este filtro.</p>}
      <ul className="space-y-3">
        {items.map((m) => <MentorRow key={m.id} m={m} reports={reports.filter((r) => r.mentorId === m.id)} actions={actions} />)}
      </ul>
    </div>
  );
}
