import { useQuery } from "@tanstack/react-query";
import type { AuditEntry } from "@chaski/contracts";
import { api } from "../../api/client";

const ENTITY: Record<string, string> = { opportunity: "convocatoria", mentor: "mentor", report: "reporte", user: "usuario", institution: "institución", photo: "foto de portada", post: "publicación", document: "un documento de mentor", course: "un curso o servicio", material: "un material", gallery: "la galería", conversation: "un chat reportado" };
const ACTION: Record<string, string> = {
  block: "Suspendió a", unblock: "Reactivó a", create: "Creó", update: "Editó", delete: "Eliminó", image: "Cambió la imagen de", announce: "Avisó sobre",
  apply: "Postuló como", close: "Cerró", "set-roles": "Cambió roles de",
  "status:aprobado": "Aprobó", "status:suspendido": "Suspendió", "status:pendiente": "Pidió cambios o devolvió a revisión", feature: "Destacó", activate: "Activó una inscripción en", unenroll: "Retiró a alguien de", "document:verificado": "Verificó", "document:rechazado": "Rechazó", "document:pendiente": "Devolvió a revisión", unfeature: "Quitó el destacado de",
};
const when = (iso: string) => new Date(iso).toLocaleString("es-PE", { dateStyle: "medium", timeStyle: "short" });

/** "Editó convocatoria", "Suspendió a usuario"… */
export const describeEntry = (e: AuditEntry) => `${ACTION[e.action] ?? e.action} ${ENTITY[e.entity] ?? e.entity}`;

export function ActivityAdmin() {
  const data = useQuery({ queryKey: ["activity"], queryFn: api.activity, staleTime: 0 });
  return (
    <div className="card">
      <ul className="divide-y divide-stone-100">
        {data.data?.items.map((e) => (
          <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm">
            <span><strong>{e.actorEmail ?? "Sistema"}</strong> · {describeEntry(e)}</span>
            <time className="text-xs text-stone-500" dateTime={e.createdAt}>{when(e.createdAt)}</time>
          </li>
        ))}
      </ul>
      {data.data?.items.length === 0 && <p className="mt-3 text-sm text-stone-500">Aún no hay actividad.</p>}
    </div>
  );
}
