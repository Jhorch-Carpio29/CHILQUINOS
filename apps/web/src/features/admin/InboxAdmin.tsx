import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { useFeedback } from "../../shared/ui/feedback";
import { formatDate } from "../../shared/dates";
import { useSession } from "../auth/useSession";
import { ChatThread } from "../messages/ChatThread";
import { QuestionItem } from "../messages/Questions";

/** Dudas de los cursos y conversaciones que alguien reportó. */
export function InboxAdmin() {
  const { hasRole } = useSession();
  const { toast } = useFeedback();
  const qc = useQueryClient();
  const [open, setOpen] = useState<string | null>(null);
  const questions = useQuery({ queryKey: ["pending-questions"], queryFn: api.pendingQuestions, enabled: hasRole("admin"), refetchInterval: 30_000 });
  const reports = useQuery({ queryKey: ["conversation-reports"], queryFn: api.conversationReports, refetchInterval: 30_000 });
  const resolve = useMutation({
    mutationFn: api.resolveConversation,
    onSuccess: () => { toast("Reporte cerrado."); setOpen(null); void qc.invalidateQueries({ queryKey: ["conversation-reports"] }); },
    onError: (e: Error) => toast(e.message, "error"),
  });
  if (reports.isLoading) return <Skeleton />;

  return (
    <div className="space-y-8">
      {hasRole("admin") && (
        <section>
          <h2 className="mb-3 text-lg font-bold">Preguntas de cursos por responder ({questions.data?.items.length ?? 0})</h2>
          {questions.data?.items.length === 0 && <p className="card text-sm text-stone-500">Nada pendiente.</p>}
          <ul className="space-y-3">{questions.data?.items.map((q) => <QuestionItem key={q.id} q={q} canAnswer showTarget />)}</ul>
        </section>
      )}
      <section>
        <h2 className="mb-1 text-lg font-bold">Chats reportados ({reports.data?.items.length ?? 0})</h2>
        <p className="mb-3 text-sm text-stone-500">Los chats son privados: solo se pueden leer los que alguien reportó.</p>
        {reports.data?.items.length === 0 && <p className="card text-sm text-stone-500">No hay reportes.</p>}
        <ul className="space-y-3">
          {reports.data?.items.map((r) => (
            <li key={r.id} className="card space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <Icon name="flag" className="h-5 w-5 text-red-700" />
                <div className="min-w-0 grow basis-52">
                  <p className="font-bold">{r.studentName} y {r.mentorName}</p>
                  <p className="text-sm text-stone-600">{r.reason}</p>
                  <p className="text-xs text-stone-400">{formatDate(r.lastAt)}</p>
                </div>
                <button type="button" className="btn-ghost" onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? "Ocultar" : "Leer"}</button>
                <button type="button" className="btn" onClick={() => resolve.mutate(r.id)}>Dar por atendido</button>
              </div>
              {open === r.id && <ChatThread id={r.id} review />}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-stone-500">Si un mentor actuó mal, suspéndelo en la sección Mentores.</p>
      </section>
    </div>
  );
}
