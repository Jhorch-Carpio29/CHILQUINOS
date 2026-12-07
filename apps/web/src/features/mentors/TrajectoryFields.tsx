import { EXPERIENCE_KINDS, type Achievement, type Experience, type MentorDetails } from "@chaski/contracts";
import { EXPERIENCE_LABEL } from "./labels";

type Props = { details: MentorDetails; onChange: (patch: Partial<MentorDetails>) => void };
const year = (v: string) => (v ? Number(v) : null);
const remove = <T,>(list: T[], i: number) => list.filter((_, j) => j !== i);
const change = <T,>(list: T[], i: number, patch: Partial<T>) => list.map((x, j) => (j === i ? { ...x, ...patch } : x));

export function ExperienceFields({ details, onChange }: Props) {
  const items = details.experiences;
  const set = (i: number, patch: Partial<Experience>) => onChange({ experiences: change(items, i, patch) });
  return (
    <>
      {items.map((x, i) => (
        <div key={i} className="grid gap-3 rounded-2xl border border-stone-200 p-3 sm:col-span-2 sm:grid-cols-2">
          <label className="label">Tipo
            <select className="input" value={x.kind} onChange={(e) => set(i, { kind: e.target.value as Experience["kind"] })}>
              {EXPERIENCE_KINDS.map((k) => <option key={k} value={k}>{EXPERIENCE_LABEL[k]}</option>)}
            </select>
          </label>
          <label className="label">¿Qué hiciste?
            <input className="input" required minLength={2} maxLength={100} placeholder="Practicante de soporte" value={x.title} onChange={(e) => set(i, { title: e.target.value })} />
          </label>
          <label className="label sm:col-span-2">¿Dónde?
            <input className="input" maxLength={100} placeholder="Municipalidad de Chilcas" value={x.place} onChange={(e) => set(i, { place: e.target.value })} />
          </label>
          <label className="label">Desde (año)
            <input className="input" type="number" required min={1950} max={2100} value={x.from || ""} onChange={(e) => set(i, { from: Number(e.target.value) })} />
          </label>
          <label className="label">Hasta (vacío si sigues)
            <input className="input" type="number" min={1950} max={2100} value={x.to ?? ""} onChange={(e) => set(i, { to: year(e.target.value) })} />
          </label>
          <label className="label sm:col-span-2">Qué aprendiste (opcional)
            <textarea className="input" maxLength={600} value={x.description} onChange={(e) => set(i, { description: e.target.value })} />
          </label>
          <button type="button" className="btn-ghost text-red-700 sm:col-span-2" onClick={() => onChange({ experiences: remove(items, i) })}>Quitar esta experiencia</button>
        </div>
      ))}
      {items.length < 10 && (
        <button type="button" className="btn-ghost sm:col-span-2" onClick={() => onChange({ experiences: [...items, { kind: "trabajo", title: "", place: "", from: new Date().getFullYear(), to: null, description: "" }] })}>
          + Agregar experiencia
        </button>
      )}
    </>
  );
}

export function AchievementFields({ details, onChange }: Props) {
  const items = details.achievements;
  const set = (i: number, patch: Partial<Achievement>) => onChange({ achievements: change(items, i, patch) });
  return (
    <>
      {items.map((a, i) => (
        <div key={i} className="grid gap-3 rounded-2xl border border-stone-200 p-3 sm:col-span-2 sm:grid-cols-2">
          <label className="label sm:col-span-2">Logro, beca o curso
            <input className="input" required minLength={2} maxLength={120} placeholder="Beca 18" value={a.title} onChange={(e) => set(i, { title: e.target.value })} />
          </label>
          <label className="label">Quién lo otorgó
            <input className="input" maxLength={100} placeholder="PRONABEC" value={a.place} onChange={(e) => set(i, { place: e.target.value })} />
          </label>
          <label className="label">Año
            <input className="input" type="number" min={1950} max={2100} value={a.year ?? ""} onChange={(e) => set(i, { year: year(e.target.value) })} />
          </label>
          <button type="button" className="btn-ghost text-red-700 sm:col-span-2" onClick={() => onChange({ achievements: remove(items, i) })}>Quitar este logro</button>
        </div>
      ))}
      {items.length < 10 && (
        <button type="button" className="btn-ghost sm:col-span-2" onClick={() => onChange({ achievements: [...items, { title: "", place: "", year: null }] })}>+ Agregar logro</button>
      )}
    </>
  );
}
