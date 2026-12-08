import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Question, QuestionTarget } from "@chaski/contracts";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { useFeedback } from "../../shared/ui/feedback";
import { formatDate } from "../../shared/dates";
import { useSession } from "../auth/useSession";

export function useRefreshQuestions() {
  const qc = useQueryClient();
  return () => {
    for (const key of ["questions", "pending-questions", "inbox"]) void qc.invalidateQueries({ queryKey: [key] });
  };
}

export function QuestionItem({ q, canAnswer, showTarget = false }: { q: Question; canAnswer: boolean; showTarget?: boolean }) {
  const { toast, confirm } = useFeedback();
  const refresh = useRefreshQuestions();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(q.answer ?? "");
  const onError = (e: Error) => toast(e.message, "error");
  const answer = useMutation({ mutationFn: api.answerQuestion, onSuccess: () => { toast("Respuesta publicada."); setEditing(false); refresh(); }, onError });
  const remove = useMutation({ mutationFn: api.removeQuestion, onSuccess: () => { toast("Pregunta eliminada."); refresh(); }, onError });
  const writing = canAnswer && (editing || !q.answer);

  return (
    <li className="rounded-2xl border border-stone-200 p-4">
      <p className="font-semibold">{q.body}</p>
      <p className="mt-0.5 text-xs text-stone-500">
        {q.mine ? "Tú" : q.askedBy} · {formatDate(q.createdAt)}
        {showTarget && q.targetTitle && (
          <>
            {" · "}
            <Link to={q.target === "curso" ? "/cursos/$id" : "/mentores/$id"} params={{ id: q.targetId }} className="font-semibold text-clay underline">{q.targetTitle}</Link>
          </>
        )}
      </p>
      {q.answer && !editing && <p className="mt-3 whitespace-pre-line rounded-xl bg-clay-soft p-3 text-sm">{q.answer}</p>}
      {!q.answer && !canAnswer && <p className="mt-2 inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">Esperando respuesta · solo tú la ves</p>}
      {writing && (
        <form className="mt-3 space-y-2" onSubmit={(e) => { e.preventDefault(); answer.mutate({ id: q.id, answer: text }); }}>
          <textarea className="input mt-0" required minLength={2} maxLength={1500} aria-label="Respuesta" placeholder="Escribe la respuesta (la verá todo el mundo)" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn" disabled={answer.isPending}>Responder</button>
        </form>
      )}
      {(canAnswer || q.mine) && (
        <div className="mt-2 flex gap-3 text-xs text-stone-500">
          {canAnswer && q.answer && <button type="button" className="cursor-pointer underline" onClick={() => setEditing(!editing)}>{editing ? "Cancelar" : "Editar respuesta"}</button>}
          <button type="button" className="cursor-pointer underline" onClick={async () => { if (await confirm({ title: "¿Eliminar la pregunta?", text: "Se borra también su respuesta.", action: "Eliminar", danger: true })) remove.mutate(q.id); }}>Eliminar</button>
        </div>
      )}
    </li>
  );
}

/** Preguntas públicas de un mentor o de un curso. */
export function Questions({ target, id, title = "Preguntas y respuestas" }: { target: QuestionTarget; id: string; title?: string }) {
  const { user } = useSession();
  const { toast } = useFeedback();
  const qc = useQueryClient();
  const [body, setBody] = useState("");
  const query = useQuery({ queryKey: ["questions", target, id, user?.id], queryFn: () => api.questions({ target, id }), refetchInterval: 30_000 });
  const ask = useMutation({
    mutationFn: api.ask,
    onSuccess: () => { toast("Pregunta enviada. Te avisaremos cuando respondan."); setBody(""); void qc.invalidateQueries({ queryKey: ["questions", target, id] }); },
    onError: (e: Error) => toast(e.message, "error"),
  });
  const items = query.data?.items ?? [];
  const canAnswer = query.data?.canAnswer ?? false;

  return (
    <section className="card space-y-4" id="preguntas">
      <div>
        <h2 className="flex items-center gap-2 text-lg font-bold"><Icon name="help" className="h-5 w-5 text-clay" /> {title}</h2>
        <p className="text-sm text-stone-500">Las preguntas respondidas ayudan a todos. No escribas datos personales.</p>
      </div>
      {!canAnswer && (user ? (
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); ask.mutate({ target, id, body }); }}>
          <input className="input mt-0 min-w-0 grow basis-56" required minLength={8} maxLength={500} aria-label="Tu pregunta" placeholder="Escribe tu pregunta" value={body} onChange={(e) => setBody(e.target.value)} />
          <button className="btn" disabled={ask.isPending}>Preguntar</button>
        </form>
      ) : (
        <Link to="/ingresar" className="btn-ghost">Ingresa para preguntar</Link>
      ))}
      {items.length === 0 && <p className="text-sm text-stone-500">Todavía no hay preguntas respondidas.</p>}
      <ul className="space-y-3">{items.map((q) => <QuestionItem key={q.id} q={q} canAnswer={canAnswer} />)}</ul>
    </section>
  );
}
