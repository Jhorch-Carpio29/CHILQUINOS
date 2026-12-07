import { Link } from "@tanstack/react-router";
import type { Mentor, MentorPrivate } from "@chaski/contracts";
import { Icon } from "../../shared/ui/Icon";
import { StatCard } from "../../shared/ui/StatCard";
import { useShare } from "./useShare";

type Mine = MentorPrivate & Pick<Mentor, "id" | "status" | "featured" | "story" | "realCosts" | "schedule" | "helpsWith" | "highSchool" | "details">;

const STATUS: Record<Mentor["status"], { title: string; text: string; tone: string }> = {
  pendiente: { title: "En revisión", text: "El equipo lo verá pronto. Todavía no es visible.", tone: "bg-amber-50 text-amber-900" },
  aprobado: { title: "Publicado", text: "Los estudiantes ya pueden verte y escribirte.", tone: "bg-emerald-50 text-emerald-800" },
  pausado: { title: "Pausado", text: "Nadie lo ve hasta que vuelvas a publicarlo.", tone: "bg-stone-100" },
  suspendido: { title: "Suspendido", text: "Moderación lo retiró.", tone: "bg-red-50 text-red-700" },
};

/** Tablero del mentor: estado, observaciones, cifras y qué falta mejorar. */
export function MentorOverview({ mentor: m, hasPhoto, onPause }: { mentor: Mine; hasPhoto: boolean; onPause: (paused: boolean) => void }) {
  const share = useShare();
  const status = m.status === "pendiente" && m.reviewNote
    ? { title: "Te pidieron cambios", text: "Corrige lo que dice la observación y vuelve a enviarlo.", tone: "bg-amber-50 text-amber-900" }
    : STATUS[m.status];
  const checks: [string, boolean][] = [
    ["Foto de perfil", hasPhoto],
    ["Historia de al menos 200 letras", m.story.length >= 200],
    ["Costos reales de estudiar", !!m.realCosts],
    ["Temas en los que ayudas", m.helpsWith.length > 0],
    ["Horario para responder", !!m.schedule],
    ["Colegio de procedencia", !!m.highSchool],
    ["Frase de presentación", !!m.details.headline],
    ["Al menos una experiencia", m.details.experiences.length > 0],
    ["Logros, becas o cursos", m.details.achievements.length > 0],
    ["Tu consejo", !!m.details.advice],
    ["CV subido", m.files.some((d) => d.kind === "cv")],
    ["Estudios verificados", m.files.some((d) => (d.kind === "constancia" || d.kind === "titulo") && d.status === "verificado")],
  ];
  const done = checks.filter(([, ok]) => ok).length;
  const percent = Math.round((done / checks.length) * 100);

  return (
    <section className="space-y-4" aria-label="Estado de mi perfil">
      <div className={`rounded-2xl p-4 ${status.tone}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="flex flex-wrap items-center gap-2 text-lg font-bold">
              {status.title}
              {m.featured && <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2 py-0.5 text-xs text-amber-950"><Icon name="star" className="h-3 w-3" /> Destacado</span>}
            </p>
            <p className="text-sm">{status.text}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/mentores/$id" params={{ id: m.id }} className="btn-ghost"><Icon name="eye" className="h-4 w-4" /> Ver cómo me ven</Link>
            {m.status === "aprobado" && <button type="button" className="btn-ghost" onClick={() => void share(m.id)}><Icon name="share" className="h-4 w-4" /> Compartir</button>}
            {(m.status === "aprobado" || m.status === "pausado") && (
              <button type="button" className="btn-ghost" onClick={() => onPause(m.status === "aprobado")}>{m.status === "aprobado" ? "Pausar" : "Volver a publicar"}</button>
            )}
          </div>
        </div>
        {m.reviewNote && <p className="mt-3 whitespace-pre-line rounded-xl border border-current/30 p-3 text-sm"><strong>Observación del equipo:</strong> {m.reviewNote}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard tone="azul" icon="eye" value={m.views} label="Visitas a mi perfil" />
        <StatCard tone="verde" icon="chat" value={m.contacts} label="Veces que me contactaron" />
      </div>

      <div className="card">
        <p className="flex items-center justify-between font-bold"><span>Calidad de mi perfil</span><span className="text-clay">{percent}%</span></p>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Calidad del perfil">
          <div className="accent-bg h-full rounded-full" style={{ width: `${percent}%` }} />
        </div>
        <ul className="mt-3 grid gap-1.5 text-sm sm:grid-cols-2">
          {checks.map(([label, ok]) => (
            <li key={label} className={`flex items-center gap-2 ${ok ? "" : "text-stone-500"}`}>
              {ok ? <Icon name="check" className="h-4 w-4 text-clay" /> : <span aria-hidden="true" className="mx-0.5 h-3 w-3 rounded-full border-2 border-stone-300" />}
              {label}<span className="sr-only">{ok ? " (listo)" : " (falta)"}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
