import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { useFeedback } from "../../shared/ui/feedback";

const when = (iso: string) => new Date(iso).toLocaleString("es-PE", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export function useRefreshMessages() {
  const qc = useQueryClient();
  return () => {
    for (const key of ["conversations", "inbox"]) void qc.invalidateQueries({ queryKey: [key] });
  };
}

/** Caja para escribir. Enter envía; Mayús + Enter baja de línea. */
export function Composer({ pending, placeholder, onSend, initial = "" }: { pending: boolean; placeholder: string; onSend: (body: string, clear: () => void) => void; initial?: string }) {
  const [body, setBody] = useState(initial);
  useEffect(() => setBody(initial), [initial]);
  const submit = () => {
    if (body.trim() && !pending) onSend(body.trim(), () => setBody(""));
  };
  return (
    <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <textarea
        className="input mt-0 max-h-40 min-h-11 flex-1 resize-none"
        rows={body.includes("\n") || body.length > 60 ? 3 : 1}
        maxLength={1000}
        aria-label="Mensaje"
        placeholder={placeholder}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
      />
      <button className="btn h-11 px-4" disabled={pending || !body.trim()} aria-label="Enviar"><Icon name="send" className="h-5 w-5" /></button>
    </form>
  );
}

/** Una conversación. Se actualiza sola cada pocos segundos mientras está abierta. */
export function ChatThread({ id, review = false, tall = false }: { id: string; review?: boolean; tall?: boolean }) {
  const qc = useQueryClient();
  const refresh = useRefreshMessages();
  const { toast, confirm } = useFeedback();
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const query = useQuery({ queryKey: ["conversation", id], queryFn: () => api.conversation(id), refetchInterval: 5_000 });
  const c = query.data;
  const count = c?.messages.length ?? 0;

  useEffect(() => {
    // Solo se mueve la caja del chat, no la página.
    if (list.current) list.current.scrollTop = list.current.scrollHeight;
    if (count) refresh();
  }, [count]);

  const onError = (e: Error) => toast(e.message, "error");
  const done = (data: NonNullable<typeof c>) => { qc.setQueryData(["conversation", id], data); refresh(); };
  const send = useMutation({ mutationFn: api.sendMessage, onSuccess: done, onError });
  const close = useMutation({ mutationFn: api.closeConversation, onSuccess: done, onError });
  const report = useMutation({ mutationFn: api.reportConversation, onSuccess: () => { toast("Reporte enviado. El equipo lo revisará."); setReporting(false); setReason(""); }, onError });

  if (query.isLoading) return <Skeleton />;
  if (!c) return <p className="text-sm text-red-700">No pudimos abrir esta conversación.</p>;

  return (
    <div className="space-y-3">
      <div ref={list} className={`space-y-2 overflow-y-auto rounded-2xl bg-stone-100 p-3 ${tall ? "h-[50vh]" : "max-h-80"}`} aria-live="polite">
        {c.messages.map((m) => {
          // Al revisar un reporte no hay "mío": el mentor va a la derecha.
          const right = review ? m.fromMentor : m.mine;
          return (
            <div key={m.id} className={`flex ${right ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm shadow-sm ${right ? "rounded-br-md bg-clay text-white" : "rounded-bl-md bg-white"}`}>
                {review && <p className="text-[11px] font-bold opacity-70">{m.fromMentor ? "Mentor" : "Estudiante"}</p>}
                <p className="whitespace-pre-line break-words">{m.body}</p>
                <p className={`mt-0.5 text-[10px] ${right ? "text-white/70" : "text-stone-400"}`}>{when(m.createdAt)}</p>
              </div>
            </div>
          );
        })}
      </div>

      {!review && (
        <>
          {c.closed ? (
            <p className="rounded-xl bg-amber-50 p-3 text-sm">{c.closedByMe ? "Cerraste esta conversación." : "La otra persona cerró la conversación."}</p>
          ) : (
            <Composer pending={send.isPending} placeholder="Escribe tu mensaje" onSend={(body, clear) => send.mutate({ id, body }, { onSuccess: clear })} />
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
            <span>No compartas contraseñas ni dinero. El equipo puede revisar un chat reportado.</span>
            <span className="flex gap-3">
              {(!c.closed || c.closedByMe) && (
                <button
                  type="button"
                  className="cursor-pointer underline"
                  onClick={async () => {
                    if (c.closed || (await confirm({ title: "¿Cerrar la conversación?", text: "Nadie podrá escribir hasta que la vuelvas a abrir.", action: "Cerrar", danger: true }))) close.mutate({ id, closed: !c.closed });
                  }}
                >
                  {c.closed ? "Volver a abrir" : "Cerrar chat"}
                </button>
              )}
              <button type="button" className="cursor-pointer underline" onClick={() => setReporting(!reporting)}>Reportar</button>
            </span>
          </div>
          {reporting && (
            <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); report.mutate({ id, reason }); }}>
              <textarea className="input" required minLength={10} maxLength={500} aria-label="Motivo del reporte" placeholder="Cuéntanos qué pasó" value={reason} onChange={(e) => setReason(e.target.value)} />
              <button className="btn" disabled={report.isPending}>Enviar reporte</button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
