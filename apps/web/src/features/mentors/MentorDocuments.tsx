import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { DOCUMENT_KINDS, type DocumentKind, type MentorDocument } from "@chaski/contracts";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { useFeedback } from "../../shared/ui/feedback";
import { DOCUMENT_LABEL, DOCUMENT_STATUS, fileSize } from "./labels";

/** El mentor sube sus papeles; moderación los verifica. Se guardan al instante, aparte del formulario. */
export function MentorDocuments({ files, ready }: { files: MentorDocument[]; ready: boolean }) {
  const qc = useQueryClient();
  const { toast, confirm } = useFeedback();
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<DocumentKind>("cv");
  const [title, setTitle] = useState("");
  const [shared, setShared] = useState(true);
  const refresh = () => {
    for (const key of ["my-mentor", "mentors", "mentor", "admin-mentors"]) void qc.invalidateQueries({ queryKey: [key] });
  };
  const onError = (e: Error) => toast(e.message, "error");
  const upload = useMutation({
    mutationFn: api.uploadDocument,
    onSuccess: () => { toast("Documento subido. El equipo lo revisará."); setTitle(""); refresh(); },
    onError,
  });
  const share = useMutation({ mutationFn: api.shareDocument, onSuccess: refresh, onError });
  const remove = useMutation({ mutationFn: api.removeDocument, onSuccess: () => { toast("Documento eliminado."); refresh(); }, onError });
  const shareable = kind !== "constancia";

  const pick = (file: File | undefined) => {
    if (input.current) input.current.value = "";
    if (file) upload.mutate({ file, kind, title: title.trim() || DOCUMENT_LABEL[kind], shared: shareable && shared });
  };
  const drop = async (d: MentorDocument) => {
    if (await confirm({ title: `¿Quitar "${d.title}"?`, text: "Se borra el archivo.", action: "Quitar", danger: true })) remove.mutate(d.id);
  };

  return (
    <section className="card" aria-label="Mis documentos">
      <h2 className="flex items-center gap-2 text-lg font-bold"><Icon name="shield" className="h-5 w-5 text-clay" /> Mis documentos</h2>
      <p className="mt-1 text-sm text-stone-600">
        Sube tu CV y una constancia de estudios o tu título. Cuando el equipo verifique tu constancia o título, tu perfil mostrará <strong>Estudios verificados</strong>.
      </p>
      <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm">
        Antes de subir, <strong>tapa tu DNI, dirección y teléfono</strong>. La constancia nunca se muestra a estudiantes; lo demás solo si tú lo permites, con la etiqueta "Sin verificar" hasta que el equipo lo revise.
      </p>

      {files.length > 0 && (
        <ul className="mt-4 space-y-3">
          {files.map((d) => (
            <li key={d.id} className="rounded-2xl border border-stone-200 p-3">
              <div className="flex flex-wrap items-center gap-3">
                <Icon name="book" className="h-6 w-6 text-clay" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{d.title}</p>
                  <p className="text-xs text-stone-500">{DOCUMENT_LABEL[d.kind]} · {fileSize(d.size)}</p>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${DOCUMENT_STATUS[d.status].tone}`}>{DOCUMENT_STATUS[d.status].label}</span>
                <a className="btn-ghost" href={d.url} target="_blank" rel="noreferrer">Ver</a>
                <button type="button" className="btn-ghost text-red-700" disabled={remove.isPending} onClick={() => void drop(d)}>Quitar</button>
              </div>
              {d.note && <p className="mt-2 rounded-xl bg-red-50 p-2 text-sm text-red-700"><strong>Motivo:</strong> {d.note}</p>}
              {d.kind === "constancia" ? (
                <p className="mt-2 text-xs text-stone-500">Privada: solo la ve el equipo.</p>
              ) : (
                <label className="mt-2 flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={d.shared} disabled={share.isPending} onChange={(e) => share.mutate({ id: d.id, shared: e.target.checked })} />
                  Pueden verlo los estudiantes autorizados
                </label>
              )}
            </li>
          ))}
        </ul>
      )}

      {ready ? (
        <div className="mt-4 grid gap-3 rounded-2xl bg-stone-100 p-4 sm:grid-cols-2">
          <label className="label">Tipo de documento
            <select className="input" value={kind} onChange={(e) => setKind(e.target.value as DocumentKind)}>
              {DOCUMENT_KINDS.map((k) => <option key={k} value={k}>{DOCUMENT_LABEL[k]}</option>)}
            </select>
          </label>
          <label className="label">Nombre (opcional)
            <input className="input" maxLength={100} placeholder="Matrícula 2026-II" value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          {shareable ? (
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} /> Mostrarlo a estudiantes autorizados
            </label>
          ) : <p className="text-sm text-stone-600 sm:col-span-2">Este documento es privado: solo lo ve el equipo.</p>}
          <input ref={input} type="file" className="hidden" aria-label="Archivo" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => pick(e.target.files?.[0])} />
          <button type="button" className="btn sm:col-span-2" disabled={upload.isPending} onClick={() => input.current?.click()}>
            {upload.isPending ? "Subiendo…" : "Elegir archivo y subir"}
          </button>
          <p className="text-xs text-stone-500 sm:col-span-2">PDF de hasta 5 MB o una foto. Máximo 6 documentos; un CV nuevo reemplaza al anterior.</p>
        </div>
      ) : (
        <p className="mt-4 rounded-xl bg-stone-100 p-3 text-sm">Primero envía tu perfil (botón de abajo) y aquí podrás subir tus archivos.</p>
      )}
    </section>
  );
}
