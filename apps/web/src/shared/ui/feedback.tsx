import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Icon } from "./Icon";

type Tone = "ok" | "error";
interface Toast { id: number; text: string; tone: Tone }
export interface ConfirmOptions { title: string; text: string; action: string; danger?: boolean }

interface Feedback {
  toast: (text: string, tone?: Tone) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const Context = createContext<Feedback | null>(null);

export function useFeedback() {
  const value = useContext(Context);
  if (!value) throw new Error("Falta <FeedbackProvider>");
  return value;
}

/** Avisos breves y confirmaciones propias, en lugar de alert() y confirm() del navegador. */
export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [question, setQuestion] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const next = useRef(0);

  const toast = useCallback((text: string, tone: Tone = "ok") => {
    const id = ++next.current;
    setToasts((list) => [...list, { id, text, tone }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 4500);
  }, []);
  const confirm = useCallback((options: ConfirmOptions) => new Promise<boolean>((resolve) => setQuestion({ ...options, resolve })), []);

  useEffect(() => {
    if (question) dialog.current?.showModal();
  }, [question]);

  const answer = (ok: boolean) => {
    question?.resolve(ok);
    dialog.current?.close();
    setQuestion(null);
  };

  return (
    <Context.Provider value={{ toast, confirm }}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-20 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <p key={t.id} className={`rise pointer-events-auto flex max-w-md items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${t.tone === "ok" ? "bg-emerald-700" : "bg-red-700"}`}>
            <Icon name={t.tone === "ok" ? "check" : "flag"} className="h-4 w-4" /> {t.text}
          </p>
        ))}
      </div>
      <dialog
        ref={dialog}
        onCancel={(e) => { e.preventDefault(); answer(false); }}
        className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-2xl p-6 shadow-2xl backdrop:bg-ink/50"
      >
        {question && (
          <>
            <h2 className="text-lg font-bold">{question.title}</h2>
            <p className="mt-2 text-sm text-stone-600">{question.text}</p>
            <div className="mt-5 flex justify-end gap-2">
              <button className="btn-ghost" onClick={() => answer(false)}>Cancelar</button>
              <button className={`btn ${question.danger ? "bg-red-700 hover:bg-red-800" : ""}`} onClick={() => answer(true)}>{question.action}</button>
            </div>
          </>
        )}
      </dialog>
    </Context.Provider>
  );
}
