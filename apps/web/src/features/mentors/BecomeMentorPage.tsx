import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MentorInput } from "@chaski/contracts";
import { api } from "../../api/client";
import { SignInPrompt } from "../../shared/SignInPrompt";
import { Avatar } from "../../shared/ui/Avatar";
import { useAccount } from "../account/useAccount";
import { useSession } from "../auth/useSession";

const EMPTY: MentorInput = {
  displayName: "", highSchool: null, graduationYear: null, career: "", institution: "", city: "",
  story: "", realCosts: null, helpsWith: [], schedule: null, languages: [], whatsappNumber: "",
};
const split = (v: string, max: number) => v.split(",").map((x) => x.trim()).filter(Boolean).slice(0, max);

const STATUS: Record<string, string> = {
  pendiente: "En revisión: aún no es visible.",
  aprobado: "Publicado y visible.",
  pausado: "Pausado: nadie lo ve.",
  suspendido: "Suspendido por moderación.",
};

export function BecomeMentorPage() {
  const { user, loading } = useSession();
  const { account, displayName } = useAccount();
  const qc = useQueryClient();
  const mine = useQuery({ queryKey: ["my-mentor"], queryFn: api.myMentor, enabled: !!user });
  const [form, setForm] = useState<MentorInput>(EMPTY);
  const [helps, setHelps] = useState("");
  const [languages, setLanguages] = useState("Castellano, Quechua");
  const current = mine.data?.mentor;

  useEffect(() => {
    if (!current) return;
    const { id: _id, status: _status, photoUrl: _photo, ...input } = current;
    setForm(input);
    setHelps(input.helpsWith.join(", "));
    setLanguages(input.languages.join(", "));
  }, [current]);

  const refresh = () => qc.invalidateQueries({ queryKey: ["my-mentor"] });
  const save = useMutation({ mutationFn: api.saveMentor, onSuccess: refresh });
  const pause = useMutation({ mutationFn: api.pauseMentor, onSuccess: refresh });

  if (loading) return <p>Cargando…</p>;
  if (!user) return <SignInPrompt text="Ingresa para crear tu perfil de mentor." />;

  const field = (key: keyof MentorInput, label: string, required = false) => (
    <label className="text-sm font-semibold">
      {label}
      <input className="input" required={required} value={(form[key] as string | null) ?? ""} onChange={(e) => setForm({ ...form, [key]: e.target.value || (required ? "" : null) })} />
    </label>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-3xl font-extrabold">Mi perfil de mentor</h1>
      <p className="text-stone-600">Solo para mayores de edad. Antes completa tu año de nacimiento en <Link to="/mi-ruta" className="text-clay underline">tu perfil</Link>.</p>
      <div className="card flex flex-wrap items-center gap-4">
        <Avatar src={account?.avatarUrl} name={form.displayName || displayName} />
        <p className="min-w-0 flex-1 text-sm text-stone-600">Tu foto de mentor es la de tu cuenta. Un rostro visible genera confianza.</p>
        <Link to="/perfil" className="btn-ghost">{account?.avatarUrl ? "Cambiar foto" : "Subir foto"}</Link>
      </div>
      {current && (
        <div className="card flex flex-wrap items-center justify-between gap-3">
          <span className="font-semibold">{STATUS[current.status]}</span>
          {(current.status === "aprobado" || current.status === "pausado") && (
            <button className="btn-ghost" onClick={() => pause.mutate(current.status === "aprobado")}>
              {current.status === "aprobado" ? "Pausar mi perfil" : "Volver a publicar"}
            </button>
          )}
        </div>
      )}
      <form
        className="card grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate({ ...form, helpsWith: split(helps, 10), languages: split(languages, 5) });
        }}
      >
        {field("displayName", "Nombre que verán", true)}
        <label className="text-sm font-semibold">
          WhatsApp (con código de país)
          <input className="input" required placeholder="+51999999999" value={form.whatsappNumber} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value.replace(/\s/g, "") })} />
        </label>
        {field("career", "Carrera", true)}
        {field("institution", "Institución", true)}
        {field("city", "Ciudad", true)}
        {field("highSchool", "Colegio")}
        <label className="text-sm font-semibold">
          Año en que saliste del colegio
          <input className="input" type="number" min={1950} max={2100} value={form.graduationYear ?? ""} onChange={(e) => setForm({ ...form, graduationYear: e.target.value ? Number(e.target.value) : null })} />
        </label>
        {field("schedule", "¿Cuándo puedes responder?")}
        <label className="text-sm font-semibold sm:col-span-2">
          Tu historia: cómo ingresaste y qué aprendiste
          <textarea className="input min-h-28" required maxLength={4000} value={form.story} onChange={(e) => setForm({ ...form, story: e.target.value })} />
        </label>
        <label className="text-sm font-semibold sm:col-span-2">
          Cuánto cuesta de verdad vivir y estudiar
          <textarea className="input" maxLength={2000} value={form.realCosts ?? ""} onChange={(e) => setForm({ ...form, realCosts: e.target.value || null })} />
        </label>
        <label className="text-sm font-semibold">
          Ayudo con (separa con comas)
          <input className="input" placeholder="admisión, becas, alojamiento" value={helps} onChange={(e) => setHelps(e.target.value)} />
        </label>
        <label className="text-sm font-semibold">
          Idiomas
          <input className="input" value={languages} onChange={(e) => setLanguages(e.target.value)} />
        </label>
        <p className="text-sm text-stone-500 sm:col-span-2">
          Tu número no se muestra en listas: solo usuarios registrados y autorizados reciben el botón para escribirte. Cada cambio vuelve a revisión.
        </p>
        {save.isError && <p className="text-sm text-red-700 sm:col-span-2">{save.error.message}</p>}
        {save.isSuccess && <p className="text-sm text-green-700 sm:col-span-2">Enviado a revisión.</p>}
        <button className="btn sm:col-span-2" disabled={save.isPending}>Enviar a revisión</button>
      </form>
    </div>
  );
}
