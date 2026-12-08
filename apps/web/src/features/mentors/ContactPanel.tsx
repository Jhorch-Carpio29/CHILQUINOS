import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { Mentor } from "@chaski/contracts";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { useFeedback } from "../../shared/ui/feedback";
import { useSession } from "../auth/useSession";
import { ChatThread, Composer, useRefreshMessages } from "../messages/ChatThread";

const STARTERS = ["¿Cómo te preparaste para ingresar?", "¿Cuánto gastas al mes?", "¿Cómo conseguiste cuarto?", "¿Qué te habría gustado saber antes?"];

/** Adónde ir cuando todavía no se puede contactar. */
function nextStep(user: unknown) {
  return user ? ({ to: "/mi-ruta", label: "Completar mi perfil" } as const) : ({ to: "/ingresar", label: "Ingresar o crear cuenta" } as const);
}

/** El botón de WhatsApp siempre se ve: si falta un paso, lleva a darlo. */
export function WhatsAppButton({ m, className = "w-full" }: { m: Mentor; className?: string }) {
  const { user } = useSession();
  const style = `inline-flex items-center justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-bold text-white shadow-md transition hover:-translate-y-px hover:bg-green-700 ${className}`;
  const content = <><Icon name="chat" /> Escribir por WhatsApp</>;
  if (m.whatsappUrl) {
    return <a className={style} href={m.whatsappUrl} target="_blank" rel="noreferrer" onClick={() => void api.contactMentor(m.id).catch(() => {})}>{content}</a>;
  }
  if (m.status !== "aprobado") return null;
  return <Link to={nextStep(user).to} className={style} title={m.contactBlockedReason ?? undefined}>{content}</Link>;
}

export function ContactPanel({ m }: { m: Mentor }) {
  const { user } = useSession();
  if (m.status !== "aprobado") return <p className="rounded-xl bg-amber-50 p-3 text-sm">Vista previa: este perfil todavía no está publicado.</p>;
  return (
    <div className="space-y-3">
      <WhatsAppButton m={m} />
      {m.canManage && <p className="text-xs text-stone-500">Así lo ven los estudiantes autorizados.</p>}
      {m.contactBlockedReason && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm">
          {m.contactBlockedReason} <Link to={nextStep(user).to} className="font-semibold text-clay underline">{nextStep(user).label}</Link>
        </p>
      )}
    </div>
  );
}

/** Chat privado dentro del perfil del mentor. */
export function MentorChat({ m }: { m: Mentor }) {
  const { user } = useSession();
  const { toast } = useFeedback();
  const refresh = useRefreshMessages();
  const [draft, setDraft] = useState("");
  const mine = useQuery({ queryKey: ["conversations"], queryFn: api.conversations, enabled: !!user && m.canChat });
  const start = useMutation({ mutationFn: api.startChat, onSuccess: () => { toast("Mensaje enviado."); refresh(); }, onError: (e: Error) => toast(e.message, "error") });
  if (m.status !== "aprobado") return null;
  const conversation = mine.data?.items.find((x) => x.mentorId === m.id && !x.asMentor);
  const first = m.displayName.split(" ")[0];

  return (
    <section className="card space-y-4" id="chat">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-bold"><Icon name="chat" className="h-5 w-5 text-clay" /> Chat con {first}</h2>
          <p className="text-sm text-stone-500">Privado, dentro de Chaski y sin compartir tu número.</p>
        </div>
        {(conversation || m.canManage) && <Link to="/mensajes" search={conversation ? { c: conversation.id } : {}} className="btn-ghost">Mis mensajes</Link>}
      </div>
      {conversation ? (
        <ChatThread id={conversation.id} />
      ) : m.canChat ? (
        <>
          <div className="flex flex-wrap gap-2">
            {STARTERS.map((x) => <button key={x} type="button" className="cursor-pointer rounded-full border border-stone-300 px-3 py-1 text-sm transition hover:border-clay hover:bg-clay-soft" onClick={() => setDraft(x)}>{x}</button>)}
          </div>
          <Composer pending={start.isPending} initial={draft} placeholder={`Hola ${first}, quiero preguntarte…`} onSend={(body, clear) => start.mutate({ mentorId: m.id, body }, { onSuccess: clear })} />
        </>
      ) : m.canManage ? (
        <p className="rounded-xl bg-stone-100 p-3 text-sm">Aquí escriben los estudiantes. El mentor responde desde <strong>Mensajes</strong> en su área.</p>
      ) : (
        <div className="rounded-2xl border border-dashed border-stone-300 p-5 text-center">
          <Icon name="lock" className="mx-auto h-6 w-6 text-stone-400" />
          <p className="mt-2 text-sm">{m.contactBlockedReason}</p>
          <Link to={nextStep(user).to} className="btn mt-3">{nextStep(user).label}</Link>
        </div>
      )}
    </section>
  );
}
