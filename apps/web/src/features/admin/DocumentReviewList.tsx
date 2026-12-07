import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { MentorDocument } from "@chaski/contracts";
import { api } from "../../api/client";
import { useFeedback } from "../../shared/ui/feedback";
import { DOCUMENT_LABEL, DOCUMENT_STATUS, fileSize } from "../mentors/labels";

function Row({ d }: { d: MentorDocument }) {
  const qc = useQueryClient();
  const { toast } = useFeedback();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");
  const review = useMutation({
    mutationFn: api.reviewDocument,
    onSuccess: () => {
      toast("Documento actualizado.");
      setRejecting(false);
      for (const key of ["admin-mentors", "mentors", "mentor", "my-mentor", "activity"]) void qc.invalidateQueries({ queryKey: [key] });
    },
    onError: (e: Error) => toast(e.message, "error"),
  });

  return (
    <li className="rounded-2xl border border-stone-200 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{d.title}</p>
          <p className="text-xs text-stone-500">{DOCUMENT_LABEL[d.kind]} · {fileSize(d.size)} · {d.shared ? "visible para estudiantes" : "privado"}</p>
        </div>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${DOCUMENT_STATUS[d.status].tone}`}>{DOCUMENT_STATUS[d.status].label}</span>
        <a className="btn-ghost" href={d.url} target="_blank" rel="noreferrer">Abrir</a>
        {d.status !== "verificado" && <button type="button" className="btn" disabled={review.isPending} onClick={() => review.mutate({ id: d.id, status: "verificado" })}>Verificar</button>}
        {d.status !== "rechazado" && <button type="button" className="btn-ghost text-red-700" onClick={() => setRejecting(!rejecting)}>Rechazar</button>}
      </div>
      {d.note && <p className="mt-2 text-red-700">Motivo: {d.note}</p>}
      {rejecting && (
        <form className="mt-2 flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); review.mutate({ id: d.id, status: "rechazado", note }); }}>
          <input className="input mt-0 min-w-0 flex-1" aria-label="Motivo del rechazo" placeholder="Motivo (lo verá el mentor)" required maxLength={300} autoFocus value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="btn" disabled={review.isPending}>Confirmar rechazo</button>
        </form>
      )}
    </li>
  );
}

export function DocumentReviewList({ files }: { files: MentorDocument[] }) {
  return (
    <div>
      <p className="mb-2 text-stone-500">Documentos</p>
      {files.length === 0 ? <p>No ha subido documentos.</p> : <ul className="space-y-2">{files.map((d) => <Row key={d.id} d={d} />)}</ul>}
    </div>
  );
}
