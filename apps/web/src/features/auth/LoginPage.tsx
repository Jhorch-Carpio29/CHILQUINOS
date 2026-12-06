import { useState } from "react";
import { Navigate, useNavigate } from "@tanstack/react-router";
import { api } from "../../api/client";
import { useSession } from "./useSession";

export function LoginPage() {
  const nav = useNavigate();
  const { user, refresh } = useSession();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"email" | "code">("email");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };

  // Quien ya tiene la sesión abierta entra directo, sin pedir código.
  if (user && step === "email") return <Navigate to="/inicio" />;

  return (
    <div className="card mx-auto grid max-w-4xl overflow-hidden p-0 md:grid-cols-2">
      <div className="hidden flex-col justify-end bg-gradient-to-br from-clay to-clay-dark p-8 text-white md:flex">
        <img src="/favicon.svg" alt="" className="mb-auto h-12 w-12" />
        <p className="text-2xl font-extrabold">Tu cuenta, tu ruta</p>
        <ul className="mt-3 space-y-2 text-sm text-amber-50">
          <li>Avisos antes de que cierre cada convocatoria</li>
          <li>Mentores de tu tierra</li>
          <li>Gratis y sin contraseñas</li>
        </ul>
      </div>
      <div className="p-8">
        <h1 className="text-2xl font-extrabold">Ingresa a Chaski</h1>
        <p className="mt-1 text-sm text-stone-600">Sin contraseñas. El código solo se pide la primera vez en cada celular o computadora; después entras directo.</p>
        {step === "email" ? (
          <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.requestOtp(email); setStep("code"); }); }}>
            <label className="block text-sm font-semibold" htmlFor="email">Tu correo</label>
            <input id="email" type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@gmail.com" />
            <button className="btn w-full" disabled={busy}>Enviarme el código</button>
          </form>
        ) : (
          <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); run(async () => { await api.verifyOtp(email, code); await refresh(); nav({ to: "/inicio" }); }); }}>
            <label className="block text-sm font-semibold" htmlFor="code">Código de 6 dígitos enviado a {email}</label>
            <input id="code" inputMode="numeric" pattern="\d{6}" maxLength={6} required className="input text-center text-2xl tracking-[0.5em]" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            <button className="btn w-full" disabled={busy}>Entrar</button>
            <button type="button" className="text-sm text-clay underline" onClick={() => setStep("email")}>Usar otro correo</button>
          </form>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      </div>
    </div>
  );
}
