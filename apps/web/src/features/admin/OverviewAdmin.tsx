import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Icon, type IconName } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { closingLabel } from "../../shared/dates";
import { ROLE_INFO } from "../../shared/roles";
import { useAccount } from "../account/useAccount";
import { AreaChart, BarList } from "./charts";
import { describeEntry } from "./ActivityAdmin";
import type { AdminTab } from "./tabs";

const KIND_LABEL = { beca: "Becas", admision: "Admisión", curso: "Cursos", programa: "Programas" } as const;

const QUICK: { tab: AdminTab; label: string; icon: IconName }[] = [
  { tab: "catalogo", label: "Nueva convocatoria", icon: "calendar" },
  { tab: "instituciones", label: "Agregar institución", icon: "building" },
  { tab: "portada", label: "Fotos de portada", icon: "camera" },
];

function Metric({ tab, icon, tone, value, label, hint }: { tab: AdminTab; icon: IconName; tone: string; value: number; label: string; hint: string }) {
  return (
    <Link to="/admin" search={{ seccion: tab }} className="card-link relative overflow-hidden">
      <span className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${tone}`} />
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-stone-600">{label}</span>
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm ${tone}`}><Icon name={icon} /></span>
      </span>
      <span className="mt-2 block text-4xl font-extrabold tracking-tight">{value}</span>
      <span className="block text-xs text-stone-500">{hint}</span>
    </Link>
  );
}

function Panel({ title, subtitle, children, action }: { title: string; subtitle: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-bold">{title}</h2>
          <p className="text-sm text-stone-500">{subtitle}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function OverviewAdmin() {
  const { data: s, isError } = useQuery({ queryKey: ["stats"], queryFn: api.stats, staleTime: 0 });
  const activity = useQuery({ queryKey: ["activity"], queryFn: api.activity, staleTime: 0 });
  const { displayName } = useAccount();
  if (isError) return <p className="text-red-700">No se pudo cargar el resumen.</p>;
  if (!s) return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Skeleton count={4} className="h-40" /></div>;

  const pending = s.mentors.pending + s.openReports;
  const month = s.signups.reduce((sum, d) => sum + d.count, 0);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Buenos días" : hour < 19 ? "Buenas tardes" : "Buenas noches";

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-stone-200 bg-gradient-to-br from-clay-soft to-amber-100/60 p-6 dark:from-clay-soft dark:to-transparent">
        <p className="text-2xl font-extrabold">{greeting}, {displayName}</p>
        <p className="mt-1 text-sm text-stone-600">
          {pending > 0 ? `Tienes ${s.mentors.pending} mentor(es) por revisar y ${s.openReports} reporte(s) abierto(s).` : "No hay nada pendiente de revisar."}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <Link key={q.tab} to="/admin" search={{ seccion: q.tab }} className="btn-ghost"><Icon name={q.icon} className="h-4 w-4" /> {q.label}</Link>
          ))}
          {pending > 0 && <Link to="/admin" search={{ seccion: "mentores" }} className="btn">Revisar pendientes <Icon name="arrow" className="h-4 w-4" /></Link>}
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric tab="usuarios" icon="users" tone="from-sky-500 to-indigo-600" value={s.users.total} label="Personas" hint={`${s.users.students} estudiantes · +${s.users.newThisWeek} esta semana`} />
        <Metric tab="catalogo" icon="calendar" tone="from-orange-500 to-clay" value={s.opportunities.open} label="Convocatorias vigentes" hint={`${s.opportunities.closingSoon} cierran en 10 días`} />
        <Metric tab="mentores" icon="shield" tone="from-emerald-500 to-teal-700" value={s.mentors.approved} label="Mentores publicados" hint={`${s.mentors.pending} por revisar`} />
        <Metric tab="catalogo" icon="bell" tone="from-violet-500 to-fuchsia-700" value={s.follows} label="Seguimientos" hint={`${s.emailsSent} avisos enviados por correo`} />
      </div>

      <Panel title="Registros nuevos" subtitle={`${month} en los últimos 30 días`}>
        <AreaChart data={s.signups} unit="registros" />
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer text-stone-500">Ver como tabla</summary>
          <table className="mt-2 w-full max-w-xs text-left">
            <thead><tr><th>Día</th><th className="text-right">Registros</th></tr></thead>
            <tbody>
              {s.signups.filter((d) => d.count).map((d) => <tr key={d.day}><td>{d.day}</td><td className="text-right tabular-nums">{d.count}</td></tr>)}
            </tbody>
          </table>
        </details>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Convocatorias vigentes por tipo" subtitle="Qué estás ofreciendo hoy">
          <BarList items={s.byKind.map((k) => ({ label: KIND_LABEL[k.kind], count: k.count }))} empty="No hay convocatorias vigentes." />
        </Panel>
        <Panel title="Personas por rol" subtitle="Cómo se reparte la comunidad">
          <BarList items={s.byRole.map((r) => ({ label: ROLE_INFO[r.role].label, count: r.count }))} empty="Aún no hay personas registradas." />
        </Panel>
        <Panel title="Próximos cierres" subtitle="Lo que vence primero">
          <ul className="mt-3 divide-y divide-stone-100">
            {s.closingSoonList.map((o) => {
              const closing = closingLabel(o.closesAt);
              return (
                <li key={o.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <Link to="/convocatorias/$id" params={{ id: o.id }} className="min-w-0 truncate font-semibold hover:underline">{o.title}</Link>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${closing.urgent ? "bg-red-100 text-red-700" : "bg-stone-100 text-stone-700"}`}>{closing.text}</span>
                </li>
              );
            })}
          </ul>
          {s.closingSoonList.length === 0 && <p className="mt-3 text-sm text-stone-500">No hay cierres próximos.</p>}
        </Panel>
        <Panel title="Lo más seguido" subtitle="Lo que más interesa">
          <BarList items={s.mostFollowed.map((o) => ({ label: o.title, count: o.follows }))} empty="Todavía nadie sigue una convocatoria." />
        </Panel>
      </div>

      <Panel title="Actividad reciente" subtitle="Los últimos cambios" action={<Link to="/admin" search={{ seccion: "actividad" }} className="text-sm font-bold text-clay hover:underline">Ver todo</Link>}>
        <ul className="mt-3 divide-y divide-stone-100">
          {activity.data?.items.slice(0, 5).map((e) => (
            <li key={e.id} className="py-2.5 text-sm"><strong>{e.actorEmail ?? "Sistema"}</strong> · {describeEntry(e)}</li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
