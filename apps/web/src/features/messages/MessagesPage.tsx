import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Avatar } from "../../shared/ui/Avatar";
import { Icon } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { SignInPrompt } from "../../shared/SignInPrompt";
import { formatDate } from "../../shared/dates";
import { useSession } from "../auth/useSession";
import { ChatThread } from "./ChatThread";
import { QuestionItem } from "./Questions";

/** Bandeja de la persona: chats privados y, para un mentor, las preguntas que le faltan responder. */
export function MessagesPage() {
  const { user, loading, hasRole } = useSession();
  const { c: selected } = useSearch({ from: "/mensajes" });
  const navigate = useNavigate();
  const list = useQuery({ queryKey: ["conversations"], queryFn: api.conversations, enabled: !!user, refetchInterval: 15_000 });
  const pending = useQuery({ queryKey: ["pending-questions"], queryFn: api.pendingQuestions, enabled: !!user, refetchInterval: 30_000 });
  if (loading) return <Skeleton />;
  if (!user) return <SignInPrompt text="Ingresa para ver tus mensajes." />;

  const items = list.data?.items ?? [];
  const open = items.find((x) => x.id === selected) ?? null;
  const questions = pending.data?.items ?? [];
  const pick = (id: string | undefined) => void navigate({ to: "/mensajes", search: id ? { c: id } : {} });

  return (
    <div className="space-y-6">
      {questions.length > 0 && (
        <section className="card space-y-3">
          <h2 className="text-lg font-bold">Preguntas por responder ({questions.length})</h2>
          <ul className="space-y-3">{questions.map((q) => <QuestionItem key={q.id} q={q} canAnswer showTarget />)}</ul>
        </section>
      )}

      {list.isLoading && <Skeleton />}
      {list.data && items.length === 0 && (
        <div className="card mx-auto max-w-lg text-center">
          <Icon name="chat" className="mx-auto h-10 w-10 text-clay" />
          <h2 className="mt-2 text-lg font-bold">Todavía no tienes conversaciones</h2>
          <p className="mt-1 text-sm text-stone-600">{hasRole("joven") ? "Entra al perfil de un mentor y escríbele." : "Cuando un estudiante te escriba, aparecerá aquí."}</p>
          {hasRole("joven") && <Link to="/mentores" className="btn mt-4">Ver mentores</Link>}
        </div>
      )}

      {items.length > 0 && (
        <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
          <ul className={`space-y-2 ${open ? "hidden lg:block" : ""}`}>
            {items.map((x) => (
              <li key={x.id}>
                <button type="button" aria-current={x.id === open?.id ? "true" : undefined} onClick={() => pick(x.id)} className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-3 text-left transition hover:border-clay/50 ${x.id === open?.id ? "border-clay bg-clay-soft" : "border-stone-200 bg-(--surface)"}`}>
                  <Avatar src={x.otherPhoto} name={x.otherName} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2"><span className="truncate font-semibold">{x.otherName}</span><span className="shrink-0 text-[11px] text-stone-400">{formatDate(x.lastAt)}</span></span>
                    <span className={`block truncate text-sm ${x.unread ? "font-semibold" : "text-stone-500"}`}>{x.lastMessage}</span>
                  </span>
                  {x.unread > 0 && <span className="rounded-full bg-red-600 px-2 text-[11px] font-bold text-white">{x.unread}</span>}
                </button>
              </li>
            ))}
          </ul>
          {open ? (
            <section className="card space-y-3">
              <div className="flex items-center gap-3">
                <button type="button" className="btn-ghost px-3 lg:hidden" aria-label="Volver a la lista" onClick={() => pick(undefined)}>←</button>
                <Avatar src={open.otherPhoto} name={open.otherName} size="sm" />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-bold">{open.otherName}</h2>
                  <p className="text-xs text-stone-500">{open.asMentor ? "Estudiante" : "Mentor"}</p>
                </div>
                {!open.asMentor && <Link to="/mentores/$id" params={{ id: open.mentorId }} className="btn-ghost">Ver perfil</Link>}
              </div>
              <ChatThread key={open.id} id={open.id} tall />
            </section>
          ) : (
            <p className="card hidden items-center justify-center text-sm text-stone-500 lg:flex">Elige una conversación.</p>
          )}
        </div>
      )}
    </div>
  );
}
