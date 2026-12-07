import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MENTOR_SITUATIONS, type MentorInput, type MentorSituation } from "@chaski/contracts";
import { api } from "../../api/client";
import { Avatar } from "../../shared/ui/Avatar";
import { Banner } from "../../shared/ui/Banner";
import { Icon, type IconName } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { useFeedback } from "../../shared/ui/feedback";
import { useAccount } from "../account/useAccount";
import { useSession } from "../auth/useSession";
import { SITUATION_LABEL } from "./situation";

type Form = Omit<MentorInput, "situation" | "birthYear" | "helpsWith" | "languages"> & { situation: MentorSituation | ""; birthYear: number | null };

const EMPTY: Form = {
  displayName: "", highSchool: null, graduationYear: null, situation: "", career: "", institution: "", city: "",
  story: "", realCosts: null, schedule: null, whatsappNumber: "", birthYear: null,
};
const split = (v: string, max: number) => v.split(",").map((x) => x.trim()).filter(Boolean).slice(0, max);

const STATUS: Record<string, { text: string; tone: string }> = {
  pendiente: { text: "En revisión: el equipo lo verá pronto. Todavía no es visible.", tone: "bg-amber-50 text-amber-900" },
  aprobado: { text: "Publicado: los estudiantes ya pueden verte.", tone: "bg-emerald-50 text-emerald-800" },
  pausado: { text: "Pausado: nadie lo ve.", tone: "bg-stone-100" },
  suspendido: { text: "Suspendido por moderación.", tone: "bg-red-50 text-red-700" },
};

const BENEFITS: { icon: IconName; title: string; text: string }[] = [
  { icon: "users", title: "Orienta a tus paisanos", text: "Cuenta cómo ingresaste, cuánto cuesta de verdad y qué harías distinto." },
  { icon: "shield", title: "Con cuidado", text: "Solo mayores de edad. Cada perfil se revisa antes de publicarse." },
  { icon: "bell", title: "A tu ritmo", text: "Te escriben por WhatsApp y puedes pausar tu perfil cuando quieras." },
];

/** Lo que ve quien todavía no tiene cuenta. */
function Landing() {
  return (
    <div className="space-y-6">
      <Banner tone="emerald" title="Sé mentor en Chaski" subtitle="¿Ya estudias una carrera o la terminaste? Alguien de Chilcas necesita escuchar cómo lo lograste.">
        <div className="flex flex-wrap gap-3">
          <Link to="/ingresar" search={{ modo: "crear", como: "mentor" }} className="inline-flex rounded-2xl bg-[#fff] px-5 py-3 font-bold text-emerald-800 transition hover:scale-105">Crear cuenta de mentor</Link>
          <Link to="/ingresar" className="inline-flex rounded-2xl border-2 border-white/60 px-5 py-3 font-bold">Ya tengo cuenta</Link>
        </div>
      </Banner>
      <div className="grid gap-4 sm:grid-cols-3">
        {BENEFITS.map((b) => (
          <div key={b.title} className="card">
            <Icon name={b.icon} className="h-8 w-8 text-clay" />
            <h2 className="mt-2 font-bold">{b.title}</h2>
            <p className="text-sm text-stone-600">{b.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Group({ step, title, children }: { step: number; title: string; children: ReactNode }) {
  return (
    <fieldset className="card">
      <legend className="sr-only">{title}</legend>
      <h2 className="flex items-center gap-3 font-bold">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-700 text-sm text-white">{step}</span>{title}
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function MentorForm() {
  const { account, displayName } = useAccount();
  const qc = useQueryClient();
  const { toast } = useFeedback();
  const mine = useQuery({ queryKey: ["my-mentor"], queryFn: api.myMentor });
  const profile = useQuery({ queryKey: ["profile"], queryFn: api.profile });
  const [form, setForm] = useState<Form>(EMPTY);
  const [helps, setHelps] = useState("");
  const [languages, setLanguages] = useState("Castellano, Quechua");
  const current = mine.data?.mentor;
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  useEffect(() => {
    if (!current) return;
    const { id: _id, status: _status, photoUrl: _photo, helpsWith, languages: spoken, situation, ...input } = current;
    set({ ...input, situation: situation ?? "" });
    setHelps(helpsWith.join(", "));
    setLanguages(spoken.join(", "));
  }, [current]);
  useEffect(() => {
    if (profile.data?.birthYear) set({ birthYear: profile.data.birthYear });
  }, [profile.data]);
  useEffect(() => {
    if (account?.name) setForm((f) => (f.displayName ? f : { ...f, displayName: account.name! }));
  }, [account]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["my-mentor"] });
    qc.invalidateQueries({ queryKey: ["session"] });
    qc.invalidateQueries({ queryKey: ["profile"] });
  };
  const onError = (e: Error) => toast(e.message, "error");
  const save = useMutation({ mutationFn: api.saveMentor, onSuccess: () => { toast("Enviado a revisión."); refresh(); }, onError });
  const pause = useMutation({ mutationFn: api.pauseMentor, onSuccess: refresh, onError });

  const text = (key: "career" | "institution" | "city" | "highSchool" | "schedule", label: string, required: boolean, placeholder = "") => (
    <label className="label">{label}
      <input className="input" required={required} placeholder={placeholder} value={form[key] ?? ""} onChange={(e) => set({ [key]: e.target.value || (required ? "" : null) })} />
    </label>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-3xl font-extrabold">Mi perfil de mentor</h1>
        <p className="mt-1 text-stone-600">Para quienes ya estudian una carrera o la terminaron. Es lo que verán los estudiantes.</p>
      </div>
      {current && (
        <div className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 ${STATUS[current.status]!.tone}`}>
          <span className="font-semibold">{STATUS[current.status]!.text}</span>
          {(current.status === "aprobado" || current.status === "pausado") && (
            <button className="btn-ghost" onClick={() => pause.mutate(current.status === "aprobado")}>
              {current.status === "aprobado" ? "Pausar mi perfil" : "Volver a publicar"}
            </button>
          )}
        </div>
      )}
      <div className="card flex flex-wrap items-center gap-4">
        <Avatar src={account?.avatarUrl} name={form.displayName || displayName} />
        <p className="min-w-0 flex-1 text-sm text-stone-600">Tu foto de mentor es la de tu cuenta. Un rostro visible genera confianza.</p>
        <Link to="/perfil" className="btn-ghost">{account?.avatarUrl ? "Cambiar foto" : "Subir foto"}</Link>
      </div>

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.situation || !form.birthYear) return;
          save.mutate({ ...form, situation: form.situation, birthYear: form.birthYear, helpsWith: split(helps, 10), languages: split(languages, 5) });
        }}
      >
        <Group step={1} title="Sobre ti">
          <label className="label">Nombre que verán
            <input className="input" required minLength={2} maxLength={100} value={form.displayName} onChange={(e) => set({ displayName: e.target.value })} />
          </label>
          <label className="label">Año de nacimiento
            <input className="input" type="number" required min={1950} max={2100} value={form.birthYear ?? ""} onChange={(e) => set({ birthYear: e.target.value ? Number(e.target.value) : null })} />
            <span className="mt-1 block text-xs font-normal text-stone-500">Debes ser mayor de edad. No se muestra.</span>
          </label>
          <label className="label sm:col-span-2">WhatsApp (con código de país)
            <input className="input" required placeholder="+51999999999" value={form.whatsappNumber} onChange={(e) => set({ whatsappNumber: e.target.value.replace(/\s/g, "") })} />
            <span className="mt-1 block text-xs font-normal text-stone-500">No aparece en listas: solo estudiantes autorizados reciben el botón para escribirte.</span>
          </label>
        </Group>

        <Group step={2} title="Tu carrera">
          <label className="label">¿En qué situación estás?
            <select className="input" required value={form.situation} onChange={(e) => set({ situation: e.target.value as MentorSituation })}>
              <option value="" disabled>Elige una</option>
              {MENTOR_SITUATIONS.map((s) => <option key={s} value={s}>{SITUATION_LABEL[s]}</option>)}
            </select>
          </label>
          {text("career", "Carrera u oficio", true, "Ingeniería de Sistemas")}
          {text("institution", "Dónde estudias o estudiaste", true, "UNSCH")}
          {text("city", "Ciudad donde vives", true, "Ayacucho")}
        </Group>

        <Group step={3} title="Tu colegio (opcional)">
          {text("highSchool", "Colegio", false)}
          <label className="label">Año en que saliste del colegio
            <input className="input" type="number" min={1950} max={2100} value={form.graduationYear ?? ""} onChange={(e) => set({ graduationYear: e.target.value ? Number(e.target.value) : null })} />
          </label>
        </Group>

        <Group step={4} title="Cómo puedes ayudar">
          <label className="label sm:col-span-2">Tu historia: cómo ingresaste y qué aprendiste
            <textarea className="input min-h-28" required maxLength={4000} value={form.story} onChange={(e) => set({ story: e.target.value })} />
          </label>
          <label className="label sm:col-span-2">Cuánto cuesta de verdad vivir y estudiar (opcional)
            <textarea className="input" maxLength={2000} value={form.realCosts ?? ""} onChange={(e) => set({ realCosts: e.target.value || null })} />
          </label>
          <label className="label">Ayudo con (separa con comas)
            <input className="input" placeholder="admisión, becas, alojamiento" value={helps} onChange={(e) => setHelps(e.target.value)} />
          </label>
          <label className="label">Idiomas
            <input className="input" value={languages} onChange={(e) => setLanguages(e.target.value)} />
          </label>
          <div className="sm:col-span-2">{text("schedule", "¿Cuándo puedes responder?", false, "Sábados por la tarde")}</div>
        </Group>

        <button className="btn w-full py-3" disabled={save.isPending}>{save.isPending ? "Enviando…" : "Enviar a revisión"}</button>
        <p className="text-center text-sm text-stone-500">Cada cambio vuelve a revisión.</p>
      </form>
    </div>
  );
}

export function BecomeMentorPage() {
  const { user, loading, onlyStaff } = useSession();
  if (loading) return <Skeleton />;
  if (!user) return <Landing />;
  if (onlyStaff) return <Navigate to="/admin" search={{ seccion: "mentores" }} replace />;
  return <MentorForm />;
}
