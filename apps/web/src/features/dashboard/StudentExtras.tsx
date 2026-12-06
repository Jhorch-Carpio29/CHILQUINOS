import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { Account } from "@chaski/contracts";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { closingLabel } from "../../shared/dates";

/** Barra de avance con los pasos que faltan. Desaparece al completarlos. */
export function ProfileProgress({ account }: { account: Account }) {
  const profile = useQuery({ queryKey: ["profile"], queryFn: api.profile });
  const follows = useQuery({ queryKey: ["follows"], queryFn: api.follows });
  if (!profile.data || !follows.data) return null;

  const steps = [
    { done: !!account.name, label: "Escribe tu nombre", to: "/perfil" as const },
    ...(account.photosEnabled ? [{ done: !!account.avatarUrl, label: "Sube tu foto", to: "/perfil" as const }] : []),
    { done: profile.data.interests.length > 0, label: "Cuenta qué te interesa", to: "/mi-ruta" as const },
    { done: follows.data.ids.length > 0, label: "Sigue una convocatoria", to: "/convocatorias" as const },
  ];
  const done = steps.filter((s) => s.done).length;
  if (done === steps.length) return null;
  const percent = Math.round((done / steps.length) * 100);

  return (
    <section className="card">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-bold">Completa tu perfil</h2>
        <span className="text-sm font-semibold text-clay">{percent}%</span>
      </div>
      <div role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Avance del perfil" className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200">
        <div className="h-full rounded-full bg-gradient-to-r from-sun to-clay transition-all" style={{ width: `${percent}%` }} />
      </div>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {steps.map((s) => (
          <li key={s.label}>
            <Link to={s.to} className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ${s.done ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-stone-200 hover:border-clay hover:text-clay"}`}>
              <Icon name={s.done ? "check" : "arrow"} className="h-4 w-4" /> {s.label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function FollowedList() {
  const follows = useQuery({ queryKey: ["follows"], queryFn: api.follows });
  const all = useQuery({ queryKey: ["opportunities", "followed"], queryFn: () => api.opportunities({ includeClosed: true }) });
  const mine = all.data?.items
    .filter((o) => follows.data?.ids.includes(o.id))
    .sort((a, b) => (a.closesAt ?? "9999").localeCompare(b.closesAt ?? "9999"));
  if (!mine?.length) return null;
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold">Mis fechas</h2>
      <ul className="space-y-2">
        {mine.map((o) => {
          const closing = o.closesAt ? closingLabel(o.closesAt) : null;
          return (
            <li key={o.id}>
              <Link to="/convocatorias/$id" params={{ id: o.id }} className="card-link flex flex-wrap items-center justify-between gap-2 p-4">
                <span className="font-bold">{o.title}</span>
                {closing && <span className={`rounded-full px-3 py-1 text-xs font-bold ${closing.urgent ? "bg-red-100 text-red-700" : "bg-stone-100 text-stone-700"}`}>{closing.text}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
