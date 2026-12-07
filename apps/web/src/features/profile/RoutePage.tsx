import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ProfileInput } from "@chaski/contracts";
import { api } from "../../api/client";
import { RoleGate } from "../../shared/RoleGate";

const SCHOOL_STAGES = ["3.º de secundaria", "4.º de secundaria", "5.º de secundaria", "Ya terminé el colegio", "Me estoy preparando para postular"];
const num = (v: string) => (v === "" ? null : Number(v));

function ProfileForm() {
  const qc = useQueryClient();
  const profile = useQuery({ queryKey: ["profile"], queryFn: api.profile });
  const [form, setForm] = useState<ProfileInput | null>(null);
  const [interests, setInterests] = useState("");

  useEffect(() => {
    if (!profile.data) return;
    const { guardianConsentAt: _consent, ...input } = profile.data;
    setForm(input);
    setInterests(input.interests.join(", "));
  }, [profile.data]);

  const save = useMutation({
    mutationFn: api.saveProfile,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["route"] });
      qc.invalidateQueries({ queryKey: ["mentor"] });
    },
  });

  if (!form) return <p className="text-stone-500">Cargando tu perfil…</p>;
  const set = (patch: Partial<ProfileInput>) => setForm({ ...form, ...patch });
  const maybeMinor = form.birthYear !== null && new Date().getFullYear() - form.birthYear <= 18;

  return (
    <form
      className="card grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const list = interests.split(",").map((i) => i.trim()).filter((i) => i.length >= 2).slice(0, 8);
        save.mutate({ ...form, interests: list });
      }}
    >
      <h2 className="text-lg font-bold sm:col-span-2">Cuéntame de ti</h2>
      <label className="text-sm font-semibold">
        Año de nacimiento
        <input className="input" type="number" min={1950} max={2100} value={form.birthYear ?? ""} onChange={(e) => set({ birthYear: num(e.target.value) })} />
      </label>
      <label className="text-sm font-semibold">
        ¿Cómo vas con el colegio?
        <select className="input" value={form.schoolYear ?? ""} onChange={(e) => set({ schoolYear: e.target.value || null })}>
          <option value="">Elige una</option>
          {SCHOOL_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          {form.schoolYear && !SCHOOL_STAGES.includes(form.schoolYear) && <option value={form.schoolYear}>{form.schoolYear}</option>}
        </select>
      </label>
      <label className="text-sm font-semibold sm:col-span-2">
        ¿Qué te interesa? (separa con comas)
        <input className="input" placeholder="enfermería, agronomía, computación" value={interests} onChange={(e) => setInterests(e.target.value)} />
      </label>
      <label className="text-sm font-semibold">
        Presupuesto al mes (S/)
        <input className="input" type="number" min={0} value={form.monthlyBudgetPen ?? ""} onChange={(e) => set({ monthlyBudgetPen: num(e.target.value) })} />
      </label>
      <label className="text-sm font-semibold">
        ¿Puedes irte a estudiar lejos?
        <select className="input" value={form.wantsToLeave === null ? "" : String(form.wantsToLeave)} onChange={(e) => set({ wantsToLeave: e.target.value === "" ? null : e.target.value === "true" })}>
          <option value="">No lo sé todavía</option>
          <option value="true">Sí</option>
          <option value="false">No, prefiero quedarme cerca</option>
        </select>
      </label>
      {maybeMinor && (
        <label className="text-sm font-semibold sm:col-span-2">
          Correo de tu tutor (para poder contactar mentores)
          <input className="input" type="email" value={form.guardianEmail ?? ""} onChange={(e) => set({ guardianEmail: e.target.value || null })} />
          <span className="font-normal text-stone-500">
            {profile.data?.guardianConsentAt ? "✅ Tu tutor ya autorizó." : "Le enviaremos un enlace para autorizar."}
          </span>
        </label>
      )}
      {save.isError && <p className="text-sm text-red-700 sm:col-span-2">{save.error.message}</p>}
      {save.isSuccess && <p className="text-sm text-green-700 sm:col-span-2">Perfil guardado.</p>}
      <button className="btn sm:col-span-2" disabled={save.isPending}>Guardar y ver mi ruta</button>
    </form>
  );
}

function RouteList() {
  const route = useQuery({ queryKey: ["route"], queryFn: api.route });
  if (!route.data) return null;
  if (route.data.items.length === 0) {
    return <p className="rounded-xl bg-amber-50 p-4 text-stone-600">Todavía no hay opciones que encajen. Prueba ampliar tus intereses o presupuesto.</p>;
  }
  return (
    <ol className="space-y-3">
      {route.data.items.map((item, i) => (
        <li key={item.opportunity.id} className="card flex gap-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-clay font-bold text-white">{i + 1}</span>
          <div>
            <Link to="/convocatorias/$id" params={{ id: item.opportunity.id }} className="font-bold hover:underline">{item.opportunity.title}</Link>
            <ul className="mt-1 list-inside list-disc text-sm text-stone-600">
              {item.reasons.map((r) => <li key={r}>{r}</li>)}
            </ul>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function RoutePage() {
  return (
    <RoleGate role="joven" signIn="Ingresa para armar tu ruta personalizada." other="Mi ruta es para quienes están por empezar a estudiar.">
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold">Mi ruta</h1>
          <p className="mt-1 text-stone-600">Para quienes van a empezar a estudiar. Con estos datos te recomendamos opciones.</p>
          <p className="mt-2 text-sm text-stone-500">¿Ya estás en la universidad o terminaste? Entonces puedes <Link to="/ser-mentor" className="font-semibold text-clay underline">ser mentor</Link>.</p>
        </div>
        <ProfileForm />
        <RouteList />
      </div>
    </RoleGate>
  );
}
