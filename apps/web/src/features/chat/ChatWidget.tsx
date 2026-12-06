import { useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { ChatResponse } from "@chaski/contracts";
import { api } from "../../api/client";

interface Msg {
  from: "yo" | "bot";
  text: string;
  sources?: ChatResponse["sources"];
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([
    { from: "bot", text: "¡Hola! Soy Chaski 🤖. Pregúntame por becas, admisión o convocatorias." },
  ]);
  const end = useRef<HTMLDivElement>(null);

  const ask = useMutation({
    mutationFn: api.chat,
    onSuccess: (r) => setMsgs((m) => [...m, { from: "bot", text: r.answer, sources: r.sources }]),
    onError: (e: Error) => setMsgs((m) => [...m, { from: "bot", text: e.message }]),
    onSettled: () => setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth" }), 50),
  });

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (!t || ask.isPending) return;
    setMsgs((m) => [...m, { from: "yo", text: t }]);
    setText("");
    ask.mutate(t);
  };

  return (
    <>
      {open && (
        <section
          aria-label="Asistente Chaski"
          className="fixed bottom-24 right-4 z-40 flex h-[28rem] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl"
        >
          <div className="flex items-center justify-between bg-clay px-4 py-3 text-white">
            <strong>Asistente Chaski</strong>
            <button onClick={() => setOpen(false)} aria-label="Cerrar chat" className="text-xl leading-none">×</button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-3 text-sm">
            {msgs.map((m, i) => (
              <div key={i} className={m.from === "yo" ? "text-right" : ""}>
                <div className={`inline-block max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 ${m.from === "yo" ? "bg-clay text-white" : "bg-amber-50 text-ink"}`}>
                  {m.text}
                </div>
                {m.sources && m.sources.length > 0 && (
                  <ul className="mt-1 space-y-0.5 text-xs text-stone-500">
                    {m.sources.map((s) => (
                      <li key={s.id}>
                        <a className="underline" href={s.url} target="_blank" rel="noreferrer">{s.title}</a> · verificado {s.verifiedAt.slice(0, 10)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
            {ask.isPending && <div className="text-stone-400">Escribiendo…</div>}
            <div ref={end} />
          </div>
          <form onSubmit={send} className="flex gap-2 border-t border-stone-200 p-2">
            <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Escribe tu pregunta…" maxLength={500} />
            <button className="btn" disabled={ask.isPending}>Enviar</button>
          </form>
        </section>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Abrir asistente de chat"
        className={`${open ? "" : "pulse-ring"} fixed bottom-5 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-clay text-2xl text-white shadow-xl transition hover:scale-105 hover:bg-clay-dark focus:outline-none focus-visible:ring-4 focus-visible:ring-sun`}
      >
        🤖
      </button>
    </>
  );
}
