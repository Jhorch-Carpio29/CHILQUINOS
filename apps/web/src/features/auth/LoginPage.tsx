import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useSearch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Andes } from "../../shared/ui/Andes";
import { Carousel } from "../../shared/ui/Carousel";
import { Icon, type IconName } from "../../shared/ui/Icon";
import { Turnstile } from "../../shared/ui/Turnstile";
import { useSession } from "./useSession";

export type LoginMode = "entrar" | "crear" | "recuperar";
export type AccountKind = "joven" | "mentor";

const COPY: Record<LoginMode, { title: string; subtitle: string; action: string }> = {
  entrar: { title: "Qué bueno verte", subtitle: "Entra con tu correo y tu contraseña.", action: "Ingresar" },
  crear: { title: "Crea tu cuenta", subtitle: "Es gratis. Confirmamos tu correo con un código, solo esta vez.", action: "Continuar" },
  recuperar: { title: "Nueva contraseña", subtitle: "Para quien la olvidó o todavía no tiene. Te enviamos un código a tu correo.", action: "Enviarme el código" },
};

const KINDS: { value: AccountKind; title: string; text: string; icon: IconName }[] = [
  { value: "joven", title: "Quiero estudiar", text: "Estoy en el colegio o ya lo terminé", icon: "book" },
  { value: "mentor", title: "Quiero orientar", text: "Ya estudio una carrera o la terminé", icon: "users" },
];

export function LoginPage() {
  const nav = useNavigate();
  const { modo, como } = useSearch({ from: "/ingresar" });
  const mode: LoginMode = modo ?? "entrar";
  const kind: AccountKind = como ?? "joven";
  const { user, refresh } = useSession();
  const config = useQuery({ queryKey: ["auth-config"], queryFn: api.authConfig, staleTime: Infinity });
  const own = useQuery({ queryKey: ["login-photos"], queryFn: api.loginPhotos });
  const cover = useQuery({ queryKey: ["site-photos"], queryFn: api.sitePhotos, enabled: own.data?.items.length === 0 });
  const photos = own.data?.items.length ? own.data.items : cover.data?.items;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [asking, setAsking] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  /** Código de fallo de la verificación, o "lenta" si tarda demasiado. */
  const [issue, setIssue] = useState("");

  // Un fallo anterior no se arrastra, y si en 20 s no hay respuesta se ofrece ayuda.
  useEffect(() => {
    setIssue("");
    if (token || asking) return;
    const timer = setTimeout(() => setIssue((current) => current || "lenta"), 20_000);
    return () => clearTimeout(timer);
  }, [token, asking, attempt, mode]);

  const home = mode === "crear" && kind === "mentor" ? "/ser-mentor" : "/inicio";
  // Quien ya tiene la sesión abierta entra directo (salvo que venga a cambiar su contraseña).
  if (user && mode !== "recuperar") return <Navigate to={home} />;

  const siteKey = config.data?.turnstileSiteKey;
  const check = !asking;
  const waiting = check && (config.isLoading || (!!siteKey && !token));

  const go = (next: LoginMode, as: AccountKind = kind) => {
    setAsking(false);
    setCode("");
    setError("");
    // La verificación solo se vuelve a pedir al cambiar de modo (ahí se monta un widget nuevo).
    // Borrar el token al cambiar el tipo de cuenta dejaba el botón bloqueado para siempre.
    if (next !== mode) setToken("");
    void nav({ to: "/ingresar", search: next === "entrar" ? {} : { modo: next, ...(as === "mentor" ? { como: as } : {}) } });
  };

  const enter = async () => {
    await refresh();
    await nav({ to: home });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "entrar") {
        await api.login(email, password, token);
        await enter();
      } else if (!asking) {
        await api.requestOtp(email, token);
        setAsking(true);
      } else {
        await api.register({ email, code, password, ...(mode === "crear" ? { name, as: kind } : {}) });
        await enter();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      // El token ya se gastó: se pide uno nuevo para el siguiente intento.
      if (check) {
        setToken("");
        setAttempt((n) => n + 1);
      }
    }
  };

  const copy = COPY[mode];
  return (
    <div data-role={mode === "crear" ? (kind === "mentor" ? "mentor" : "estudiante") : "publico"} className="card mx-auto grid max-w-5xl grid-cols-1 overflow-hidden p-0 md:grid-cols-[5fr_6fr]">
      <aside className="relative hidden min-h-[34rem] overflow-hidden md:block">
        {/* Fotos propias del ingreso (panel → Portada e ingreso); si no hay, las de la portada. */}
        {photos?.length ? <Carousel photos={photos} controls="bottom-4" caption="bottom-5 left-5" /> : <Andes className="absolute inset-0 h-full w-full" />}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/70 via-black/20 to-black/30" />
        <div className="pointer-events-none absolute inset-x-0 top-0 p-8 text-white">
          <p className="font-script text-2xl text-amber-300">Chaski</p>
          <p className="text-3xl font-bold leading-tight">Tu futuro empieza en tu tierra</p>
          <ul className="mt-4 space-y-2 text-sm font-medium">
            {["Becas y admisión verificadas", "Avisos antes de cada cierre", "Mentores de Chilcas", "Todo gratis"].map((t) => (
              <li key={t} className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 text-amber-300" /> {t}</li>
            ))}
          </ul>
        </div>
      </aside>

      <div className="min-w-0 p-4 sm:p-10">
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
                <>
                  <div role="group" aria-label="Tipo de cuenta" className="grid grid-cols-2 gap-3">
                    {KINDS.map((k) => (
                      <button key={k.value} type="button" aria-pressed={kind === k.value} onClick={() => go("crear", k.value)} className={`cursor-pointer rounded-2xl border-2 p-3 text-left transition ${kind === k.value ? "border-clay bg-clay-soft" : "border-stone-200 hover:border-stone-300"}`}>
                        <Icon name={k.icon} className={`h-6 w-6 ${kind === k.value ? "text-clay" : "text-stone-500"}`} />
                        <span className="mt-1 block text-sm font-bold">{k.title}</span>
                        <span className="block text-xs text-stone-600">{k.text}</span>
                      </button>
                    ))}
                  </div>
                  <label className="label">Nombre y apellido
                    <input className="input" required minLength={2} maxLength={80} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
                  </label>
                </>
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
              {siteKey && (
                <Turnstile
                  key={`${mode}-${attempt}`}
                  siteKey={siteKey}
                  action={mode === "entrar" ? "login" : "codigo"}
                  onToken={setToken}
                  onFail={setIssue}
                />
              )}
              {siteKey && issue && !token && (
                <div role="status" className="rounded-xl bg-amber-50 p-3 text-sm">
                  <p className="font-semibold">La verificación de seguridad no está respondiendo.</p>
                  <ul className="mt-1 list-disc pl-5">
                    <li>Presiona "Reintentar".</li>
                    <li>Si sigue igual, prueba en una ventana de incógnito, en otro navegador o con tu celular.</li>
                    <li>Los antivirus, bloqueadores o una VPN pueden impedirla.</li>
                  </ul>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <button type="button" className="btn-ghost" onClick={() => setAttempt((n) => n + 1)}>Reintentar</button>
                    {issue !== "lenta" && <span className="text-xs">Código: {issue}</span>}
                  </div>
                </div>
              )}
            </>
          ) : (
            <label className="label">Código de 6 dígitos enviado a {email}
              <input className="input text-center text-2xl tracking-[0.5em]" inputMode="numeric" pattern="\d{6}" maxLength={6} required autoComplete="one-time-code" autoFocus value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
            </label>
          )}
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
          <button className="btn w-full py-3" disabled={busy || waiting}>
            {busy ? "Un momento…" : waiting ? "Comprobando que eres una persona…" : asking ? "Confirmar y entrar" : copy.action}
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
