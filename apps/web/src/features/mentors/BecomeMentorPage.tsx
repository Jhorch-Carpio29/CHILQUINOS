import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EMPTY_MENTOR_DETAILS, MENTOR_SITUATIONS, type MentorDetails, type MentorInput, type MentorSituation } from "@chaski/contracts";
import { api } from "../../api/client";
import { Avatar } from "../../shared/ui/Avatar";
import { Banner } from "../../shared/ui/Banner";
import { Icon, type IconName } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { useFeedback } from "../../shared/ui/feedback";
import { useAccount } from "../account/useAccount";
import { useSession } from "../auth/useSession";
import { SITUATION_LABEL } from "./situation";
import { MentorOverview } from "./MentorOverview";
import { MentorDocuments } from "./MentorDocuments";
import { AchievementFields, ExperienceFields } from "./TrajectoryFields";

type Form = Omit<MentorInput, "situation" | "birthYear" | "helpsWith" | "languages"> & { situation: MentorSituation | ""; birthYear: number | null };

const EMPTY: Form = {
  displayName: "", highSchool: null, graduationYear: null, situation: "", career: "", institution: "", city: "",
  story: "", realCosts: null, schedule: null, whatsappNumber: "", birthYear: null, details: EMPTY_MENTOR_DETAILS,
};
const split = (v: string, max: number) => v.split(",").map((x) => x.trim()).filter(Boolean).slice(0, max);

const BENEFITS: { icon: IconName; title: string; text: string }[] = [
  { icon: "users", title: "Orienta a tus paisanos", text: "Cuenta cómo ingresaste, cuánto cuesta de verdad y qué harías distinto." },
  { icon: "shield", title: "Con cuidado", text: "Solo mayores de edad. Cada perfil se revisa antes de publicarse." },
  { icon: "bell", title: "A tu ritmo", text: "Te escriben por el chat o por WhatsApp y puedes pausar tu perfil cuando quieras." },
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
  // Se vuelve a consultar solo: si moderación aprueba o pide cambios, aparece sin recargar.
  const mine = useQuery({ queryKey: ["my-mentor"], queryFn: api.myMentor, refetchInterval: 30_000, refetchOnWindowFocus: true });
  const profile = useQuery({ queryKey: ["profile"], queryFn: api.profile });
  const [form, setForm] = useState<Form>(EMPTY);
  const [helps, setHelps] = useState("");
  const [languages, setLanguages] = useState("Castellano, Quechua");
  const [skills, setSkills] = useState("");
  const current = mine.data?.mentor;
  const details = form.details;
  const setDetails = (patch: Partial<MentorDetails>) => setForm((f) => ({ ...f, details: { ...f.details, ...patch } }));
  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }));

  // Solo al cargar el perfil: una actualización en segundo plano no debe borrar lo que se está escribiendo.
  useEffect(() => {
    if (!current) return;
    const { id: _id, status: _status, photoUrl: _photo, featured: _featured, reviewNote: _note, views: _views, contacts: _contacts, files: _files, helpsWith, languages: spoken, situation, ...input } = current;
    set({ ...input, situation: situation ?? "" });
    setHelps(helpsWith.join(", "));
    setLanguages(spoken.join(", "));
    setSkills(input.details.skills.join(", "));
  }, [current?.id]);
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
  const save = useMutation({ mutationFn: api.saveMentor, onSuccess: () => { toast("Enviado a revisión."); refresh(); window.scrollTo({ top: 0, behavior: "smooth" }); }, onError });
  const pause = useMutation({ mutationFn: api.pauseMentor, onSuccess: () => { refresh(); qc.invalidateQueries({ queryKey: ["mentors"] }); }, onError });

  const text = (key: "career" | "institution" | "city" | "highSchool" | "schedule", label: string, required: boolean, placeholder = "") => (
    <label className="label">{label}
      <input className="input" required={required} placeholder={placeholder} value={form[key] ?? ""} onChange={(e) => set({ [key]: e.target.value || (required ? "" : null) })} />
    </label>
  );

  const detail = (key: "headline" | "cycle" | "admissionMode" | "scholarships" | "linkedin" | "portfolio", label: string, max: number, placeholder: string, wide = false) => (
    <label className={wide ? "label sm:col-span-2" : "label"}>{label}
      <input className="input" type={key === "linkedin" || key === "portfolio" ? "url" : "text"} maxLength={max} placeholder={placeholder} value={details[key]} onChange={(e) => setDetails({ [key]: e.target.value })} />
    </label>
  );
  const long = (key: "motivation" | "advice", label: string) => (
    <label className="label sm:col-span-2">{label}
      <textarea className="input" maxLength={600} value={details[key]} onChange={(e) => setDetails({ [key]: e.target.value })} />
    </label>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div>
        <h1 className="text-3xl font-extrabold">Mi perfil de mentor</h1>
        <p className="mt-1 text-stone-600">Para quienes ya estudian una carrera o la terminaron. Es lo que verán los estudiantes.</p>
      </div>
      {current && <MentorOverview mentor={current} hasPhoto={!!account?.avatarUrl} onPause={(paused) => pause.mutate(paused)} />}
      <div className="card flex flex-wrap items-center gap-4">
        <Avatar src={account?.avatarUrl} name={form.displayName || displayName} />
        <p className="min-w-0 flex-1 text-sm text-stone-600">Tu foto de mentor es la de tu cuenta. Un rostro visible genera confianza.</p>
        <Link to="/perfil" className="btn-ghost">{account?.avatarUrl ? "Cambiar foto" : "Subir foto"}</Link>
      </div>

      <MentorDocuments files={current?.files ?? []} ready={!!current} />

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.situation || !form.birthYear) return;
          save.mutate({ ...form, situation: form.situation, birthYear: form.birthYear, helpsWith: split(helps, 10), languages: split(languages, 5), details: { ...details, skills: split(skills, 15) } });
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
          {detail("headline", "Frase de presentación (opcional)", 140, "Estudiante de Enfermería, te ayudo a postular", true)}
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
          {detail("cycle", "Ciclo o año que cursas", 40, "VI ciclo")}
          <label className="label">Año en que ingresaste
            <input className="input" type="number" min={1950} max={2100} value={details.admissionYear ?? ""} onChange={(e) => setDetails({ admissionYear: e.target.value ? Number(e.target.value) : null })} />
          </label>
          {detail("admissionMode", "Cómo ingresaste", 80, "Examen ordinario, CEPRE, primeros puestos…")}
          {detail("scholarships", "Becas o apoyos que tuviste", 300, "Beca 18, comedor universitario…")}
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
          {long("motivation", "Por qué quieres ser mentor")}
          {long("advice", "Tu consejo para quien está por salir del colegio")}
        </Group>

        <Group step={5} title="Tu experiencia (trabajos, prácticas, proyectos)">
          <ExperienceFields details={details} onChange={setDetails} />
        </Group>

        <Group step={6} title="Logros, becas y cursos">
          <AchievementFields details={details} onChange={setDetails} />
        </Group>

        <Group step={7} title="Habilidades y enlaces">
          <label className="label sm:col-span-2">Lo que sabes hacer (separa con comas)
            <input className="input" placeholder="Excel, redacción, primeros auxilios" value={skills} onChange={(e) => setSkills(e.target.value)} />
          </label>
          {detail("linkedin", "LinkedIn (opcional)", 200, "https://www.linkedin.com/in/…")}
          {detail("portfolio", "Portafolio o trabajo (opcional)", 200, "https://…")}
          <p className="text-xs text-stone-500 sm:col-span-2">Los enlaces solo los ven estudiantes autorizados.</p>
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
