import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";

const ENTITY: Record<string, string> = { opportunity: "convocatoria", mentor: "mentor", report: "reporte", user: "usuario", institution: "institución" };
const ACTION: Record<string, string> = {
  create: "Creó", update: "Editó", delete: "Eliminó", image: "Cambió la imagen de", announce: "Avisó sobre",
  apply: "Postuló como", close: "Cerró", "set-roles": "Cambió roles de",
  "status:aprobado": "Aprobó", "status:suspendido": "Suspendió", "status:pendiente": "Devolvió a revisión",
};
const when = (iso: string) => new Date(iso).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });

export function ActivityAdmin() {
  const data = useQuery({ queryKey: ["activity"], queryFn: api.activity, staleTime: 0 });
  return (
    <div className="card">
      <ul className="divide-y divide-stone-100">
        {data.data?.items.map((e) => (
          <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm">
            <span><strong>{e.actorEmail ?? "Sistema"}</strong> · {ACTION[e.action] ?? e.action} {ENTITY[e.entity] ?? e.entity}</span>
            <time className="text-xs text-stone-500" dateTime={e.createdAt}>{when(e.createdAt)}</time>
          </li>
        ))}
      </ul>
      {data.data?.items.length === 0 && <p className="mt-3 text-sm text-stone-500">Aún no hay actividad.</p>}
    </div>
  );
}
