import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Avatar } from "../../shared/ui/Avatar";
import { useFeedback } from "../../shared/ui/feedback";
import { SITUATION_LABEL } from "../mentors/situation";

export function MentorsAdmin() {
  const qc = useQueryClient();
  const { toast, confirm } = useFeedback();
  const data = useQuery({ queryKey: ["admin-mentors"], queryFn: api.adminMentors });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-mentors"] });
    qc.invalidateQueries({ queryKey: ["mentors"] });
  };
  const done = (text: string) => () => { toast(text); refresh(); };
  const onError = (e: Error) => toast(e.message, "error");
  const moderate = useMutation({ mutationFn: api.moderateMentor, onSuccess: done("Mentor actualizado."), onError });
  const close = useMutation({ mutationFn: api.closeReport, onSuccess: done("Reporte atendido."), onError });
  const suspend = async (id: string, name: string) => {
    if (await confirm({ title: `¿Suspender a ${name}?`, text: "Su perfil deja de verse y nadie podrá contactarlo.", action: "Suspender", danger: true })) {
      moderate.mutate({ id, status: "suspendido" });
    }
  };

  return (
    <div className="space-y-6">
      {data.data && data.data.reports.length > 0 && (
        <section className="card border-red-300">
          <h2 className="font-bold text-red-700">Reportes abiertos</h2>
          <ul className="mt-2 divide-y divide-stone-100">
            {data.data.reports.map((r) => (
              <li key={r.id} className="flex items-start justify-between gap-3 py-2 text-sm">
                <span><strong>{r.mentorName}:</strong> {r.reason}</span>
                <button className="btn-ghost shrink-0" onClick={() => close.mutate(r.id)}>Atendido</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {data.data?.items.length === 0 && <p className="text-stone-500">Aún no hay postulaciones de mentores.</p>}
      {data.data?.items.map((m) => (
        <section key={m.id} className="card">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-3 font-bold"><Avatar src={m.photoUrl} name={m.displayName} /> {m.displayName} <span className="chip">{m.status}</span></h3>
            <div className="flex gap-2">
              {m.status !== "aprobado" && <button className="btn" onClick={() => moderate.mutate({ id: m.id, status: "aprobado" })}>Aprobar</button>}
              {m.status !== "suspendido" && <button className="btn-ghost text-red-700" onClick={() => void suspend(m.id, m.displayName)}>Suspender</button>}
            </div>
          </div>
          <p className="mt-1 text-sm text-stone-600">{m.situation ? `${SITUATION_LABEL[m.situation]} · ` : ""}{m.career} · {m.institution} · {m.city} · WhatsApp {m.whatsappNumber}</p>
          <p className="mt-2 whitespace-pre-line text-sm">{m.story}</p>
        </section>
      ))}
    </div>
  );
}
