import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { api } from "../../api/client";
import { Andes } from "../../shared/ui/Andes";
import { Icon } from "../../shared/ui/Icon";
import { useSession } from "./useSession";

export type LoginMode = "entrar" | "crear" | "recuperar";

const COPY: Record<LoginMode, { title: string; subtitle: string; action: string }> = {
  entrar: { title: "Qué bueno verte", subtitle: "Entra con tu correo y tu contraseña.", action: "Ingresar" },
  crear: { title: "Crea tu cuenta", subtitle: "Es gratis. Confirmamos tu correo con un código, solo esta vez.", action: "Continuar" },
  recuperar: { title: "Nueva contraseña", subtitle: "Para quien la olvidó o todavía no tiene. Te enviamos un código a tu correo.", action: "Enviarme el código" },
};

export function LoginPage() {
  const nav = useNavigate();
  const { modo } = useSearch({ from: "/ingresar" });
  const mode: LoginMode = modo ?? "entrar";
  const { user, refresh } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [asking, setAsking] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Quien ya tiene la sesión abierta entra directo (salvo que venga a cambiar su contraseña).
  if (user && mode !== "recuperar") return <Navigate to="/inicio" />;

  const go = (next: LoginMode) => {
    setAsking(false);
    setCode("");
    setError("");
    void nav({ to: "/ingresar", search: next === "entrar" ? {} : { modo: next } });
  };

  const enter = async () => {
    await refresh();
    await nav({ to: "/inicio" });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "entrar") {
        await api.login(email, password);
        await enter();
      } else if (!asking) {
        await api.requestOtp(email);
        setAsking(true);
      } else {
        await api.register({ email, code, password, name: mode === "crear" ? name : undefined });
        await enter();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const copy = COPY[mode];
  return (
    <div className="card mx-auto grid max-w-5xl overflow-hidden p-0 md:grid-cols-[5fr_6fr]">
      <aside className="relative hidden min-h-[34rem] md:block">
        <Andes className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-x-0 top-0 p-8 text-white">
          <p className="text-3xl font-extrabold leading-tight">Tu futuro empieza en tu tierra</p>
          <ul className="mt-4 space-y-2 text-sm font-semibold">
            {["Becas y admisión verificadas", "Avisos antes de cada cierre", "Mentores de Chilcas", "Todo gratis"].map((t) => (
              <li key={t} className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 text-amber-300" /> {t}</li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="p-6 sm:p-10">
        {mode !== "recuperar" && (
          <div role="group" aria-label="Qué quieres hacer" className="mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-stone-100 p-1">
            {(["entrar", "crear"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => go(m)} className={`cursor-pointer rounded-xl py-2.5 text-sm font-bold transition ${mode === m ? "bg-white text-clay shadow-sm" : "text-stone-600"}`}>
                {m === "entrar" ? "Ingresar" : "Crear cuenta"}
              </button>
            ))}
          </div>
        )}
        <h1 className="text-2xl font-extrabold">{copy.title}</h1>
        <p className="mt-1 text-sm text-stone-600">{copy.subtitle}</p>

        <form className="mt-5 space-y-4" onSubmit={(e) => void submit(e)}>
          {!asking ? (
            <>
              {mode === "crear" && (
                <label className="label">Nombre y apellido
                  <input className="input" required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                </label>
              )}
              <label className="label">Correo
                <input className="input" type="email" required autoComplete="username" placeholder="tucorreo@gmail.com" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <label className="label">{mode === "recuperar" ? "Contraseña nueva" : "Contraseña"}
                <span className="relative block">
                  <input
                    className="input pr-20"
                    type={visible ? "text" : "password"}
                    required
                    minLength={mode === "entrar" ? 1 : 8}
                    maxLength={128}
                    autoComplete={mode === "entrar" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button type="button" className="absolute inset-y-0 right-3 mt-1 cursor-pointer text-xs font-bold text-clay" onClick={() => setVisible((v) => !v)}>
                    {visible ? "Ocultar" : "Ver"}
                  </button>
                </span>
                {mode !== "entrar" && <span className="mt-1 block text-xs font-normal text-stone-500">Mínimo 8 caracteres.</span>}
              </label>
            </>
          ) : (
            <label className="label">Código de 6 dígitos enviado a {email}
              <input className="input text-center text-2xl tracking-[0.5em]" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoComplete="one-time-code" autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            </label>
          )}
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
          <button className="btn w-full py-3" disabled={busy}>
            {busy ? "Un momento…" : asking ? "Confirmar y entrar" : copy.action}
          </button>
        </form>

        <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm">
          {asking && <button type="button" className="cursor-pointer text-clay underline" onClick={() => setAsking(false)}>Corregir mis datos</button>}
          {mode === "entrar" && <button type="button" className="cursor-pointer text-clay underline" onClick={() => go("recuperar")}>Olvidé mi contraseña o aún no tengo</button>}
          {mode === "recuperar" && <button type="button" className="cursor-pointer text-clay underline" onClick={() => go("entrar")}>Volver a ingresar</button>}
          <Link to="/convocatorias" className="ml-auto text-stone-500 underline">Mirar sin cuenta</Link>
        </div>
      </div>
    </div>
  );
}
