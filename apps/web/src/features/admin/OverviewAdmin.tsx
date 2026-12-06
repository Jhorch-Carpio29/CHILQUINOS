import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Icon, type IconName } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { formatDate } from "../../shared/dates";
import type { AdminTab } from "./tabs";

function Metric({ tab, icon, tone, value, label, hint }: { tab: AdminTab; icon: IconName; tone: string; value: number; label: string; hint: string }) {
  return (
    <Link to="/admin" search={{ seccion: tab }} className="card-link">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Icon name={icon} /></span>
      <span className="mt-3 block text-3xl font-extrabold tabular-nums">{value}</span>
      <span className="block text-sm font-semibold">{label}</span>
      <span className="block text-xs text-stone-500">{hint}</span>
    </Link>
  );
}

function Panel({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className="card">
      <h2 className="font-bold">{title}</h2>
      <p className="text-sm text-stone-500">{subtitle}</p>
      {children}
    </section>
  );
}

export function OverviewAdmin() {
  const { data: s, isError } = useQuery({ queryKey: ["stats"], queryFn: api.stats, staleTime: 0 });
  if (isError) return <p className="text-red-700">No se pudo cargar el resumen.</p>;
  if (!s) return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Skeleton count={4} className="h-40" /></div>;

  const top = Math.max(1, ...s.signups.map((d) => d.count));
  const pending = s.mentors.pending + s.openReports;
  return (
    <div className="space-y-6">
      {pending > 0 && (
        <Link to="/admin" search={{ seccion: "mentores" }} className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
          Tienes pendientes: {s.mentors.pending} mentor(es) por revisar y {s.openReports} reporte(s) abierto(s). <Icon name="arrow" />
        </Link>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric tab="usuarios" icon="users" tone="bg-sky-100 text-sky-800" value={s.users.total} label="Personas registradas" hint={`${s.users.students} estudiantes · ${s.users.newThisWeek} nuevas esta semana`} />
        <Metric tab="catalogo" icon="calendar" tone="bg-clay-soft text-clay" value={s.opportunities.open} label="Convocatorias vigentes" hint={`${s.opportunities.closingSoon} cierran en 10 días`} />
        <Metric tab="mentores" icon="shield" tone="bg-emerald-100 text-emerald-800" value={s.mentors.approved} label="Mentores publicados" hint={`${s.mentors.pending} por revisar`} />
        <Metric tab="catalogo" icon="bell" tone="bg-violet-100 text-violet-800" value={s.follows} label="Seguimientos" hint={`${s.emailsSent} avisos enviados por correo`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <Panel title="Registros por día" subtitle="Últimos 14 días">
          <ol className="mt-4 flex h-40 items-end gap-1.5">
            {s.signups.map((d) => (
              <li key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${formatDate(d.day)}: ${d.count}`}>
                <span className="text-xs font-semibold text-stone-600 tabular-nums">{d.count || ""}</span>
                <span className="w-full rounded-t-md bg-clay" style={{ height: d.count ? `${(d.count / top) * 75}%` : "2px", opacity: d.count ? 1 : 0.25 }} />
                <span className="text-[10px] text-stone-500">{Number(d.day.slice(8))}</span>
                <span className="sr-only">{formatDate(d.day)}: {d.count} registros</span>
              </li>
            ))}
          </ol>
        </Panel>
        <Panel title="Lo más seguido" subtitle="Convocatorias que más interesan">
          <ul className="mt-3 divide-y divide-stone-100">
            {s.mostFollowed.map((o) => (
              <li key={o.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <Link to="/convocatorias/$id" params={{ id: o.id }} className="min-w-0 truncate font-semibold hover:underline">{o.title}</Link>
                <span className="chip shrink-0">{o.follows}</span>
              </li>
            ))}
          </ul>
          {s.mostFollowed.length === 0 && <p className="mt-3 text-sm text-stone-500">Todavía nadie sigue una convocatoria.</p>}
        </Panel>
      </div>
    </div>
  );
}
