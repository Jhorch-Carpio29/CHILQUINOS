import { useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { Opportunity, OpportunityKind } from "@chaski/contracts";
import { api } from "../../api/client";
import { FollowButton } from "../notifications/FollowButton";
import { PageHeader } from "../../shared/ui/PageHeader";
import { closingLabel, formatDate } from "../../shared/dates";

const KINDS: { value: OpportunityKind | ""; label: string }[] = [
  { value: "", label: "Todo" },
  { value: "beca", label: "Becas" },
  { value: "admision", label: "Admisión" },
  { value: "curso", label: "Cursos" },
  { value: "programa", label: "Programas" },
];

export function VerifiedBadge({ date }: { date: string }) {
  return <span className="text-xs text-stone-500">Verificado el {formatDate(date)}</span>;
}

const KIND_STYLE: Record<OpportunityKind, { label: string; chip: string; band: string }> = {
  beca: { label: "Beca", chip: "bg-amber-100 text-amber-900", band: "bg-amber-400" },
  admision: { label: "Admisión", chip: "bg-sky-100 text-sky-900", band: "bg-sky-500" },
  curso: { label: "Curso", chip: "bg-emerald-100 text-emerald-900", band: "bg-emerald-500" },
  programa: { label: "Programa", chip: "bg-violet-100 text-violet-900", band: "bg-violet-500" },
};

export function OpportunityCard({ o }: { o: Opportunity }) {
  const kind = KIND_STYLE[o.kind];
  const closing = o.closesAt ? closingLabel(o.closesAt) : null;
  return (
    <Link to="/convocatorias/$id" params={{ id: o.id }} className="card-link relative flex flex-col overflow-hidden">
      <span className={`absolute inset-x-0 top-0 h-1 ${kind.band}`} />
      <div className="mb-2 flex items-center gap-2">
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${kind.chip}`}>{kind.label}</span>
        {o.status === "cerrada" && <span className="rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-semibold text-stone-700">Cerrada</span>}
      </div>
      <h3 className="font-bold">{o.title}</h3>
      <p className="mt-1 line-clamp-3 text-sm text-stone-600">{o.summary}</p>
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-xs text-stone-500">
        {closing && <span className={closing.urgent ? "rounded-full bg-red-100 px-2 py-0.5 font-bold text-red-700" : ""}>{closing.text}</span>}
        {o.city && <span>{o.city}</span>}
        {o.institutionName && <span>{o.institutionName}</span>}
        {o.costPenPerMonth !== null && <span>S/ {o.costPenPerMonth}/mes</span>}
      </div>
    </Link>
  );
}

export function CatalogList() {
  const [kind, setKind] = useState<OpportunityKind | "">("");
  const [q, setQ] = useState("");
  const query = useQuery({
    queryKey: ["opportunities", kind, q],
    queryFn: () => api.opportunities({ kind: kind || undefined, q: q || undefined }),
  });

  return (
    <div>
      <PageHeader title="Convocatorias y becas" subtitle="Cada dato muestra su fuente oficial y cuándo fue verificado." />
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <input className="input sm:max-w-xs" placeholder="Buscar: Beca 18, UNSCH, enfermería…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button key={k.value} onClick={() => setKind(k.value)} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${kind === k.value ? "bg-clay text-white" : "bg-white ring-1 ring-stone-300 hover:bg-amber-50"}`}>
              {k.label}
            </button>
          ))}
        </div>
      </div>
      {query.isLoading && <p className="mt-8 text-stone-500">Cargando…</p>}
      {query.isError && <p className="mt-8 text-red-700">No se pudo cargar el catálogo.</p>}
      {query.data && query.data.items.length === 0 && (
        <p className="mt-8 rounded-xl bg-amber-50 p-4 text-stone-600">Aún no hay convocatorias con esos filtros.</p>
      )}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {query.data?.items.map((o) => <OpportunityCard key={o.id} o={o} />)}
      </div>
    </div>
  );
}

export function CatalogDetail() {
  const { id } = useParams({ from: "/convocatorias/$id" });
  const { data: o, isLoading, isError } = useQuery({ queryKey: ["opportunity", id], queryFn: () => api.opportunity(id) });
  if (isLoading) return <p className="text-stone-500">Cargando…</p>;
  if (isError || !o) return <p className="text-red-700">No encontramos esta convocatoria.</p>;
  return (
    <article className="card mx-auto max-w-3xl sm:p-8">
      <Link to="/convocatorias" className="text-sm text-clay underline">← Volver</Link>
      <div className="mt-3 flex items-center gap-2"><span className="chip capitalize">{o.kind}</span>{o.status === "cerrada" && <span className="chip bg-stone-200">Cerrada</span>}</div>
      <h1 className="mt-2 text-2xl font-extrabold">{o.title}</h1>
      <p className="mt-3 whitespace-pre-line">{o.summary}</p>
      {o.requirements && (<><h2 className="mt-5 font-bold">Requisitos</h2><p className="whitespace-pre-line text-stone-700">{o.requirements}</p></>)}
      <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
        {o.institutionName && <div><dt className="text-stone-500">Institución</dt><dd className="font-semibold">{o.institutionName}</dd></div>}
        {o.city && <div><dt className="text-stone-500">Ciudad</dt><dd className="font-semibold">{o.city}</dd></div>}
        {o.opensAt && <div><dt className="text-stone-500">Abre</dt><dd className="font-semibold">{formatDate(o.opensAt)}</dd></div>}
        {o.closesAt && <div><dt className="text-stone-500">Cierra</dt><dd className="font-semibold">{formatDate(o.closesAt)}</dd></div>}
        {o.costPenPerMonth !== null && <div><dt className="text-stone-500">Costo mensual</dt><dd className="font-semibold">S/ {o.costPenPerMonth}</dd></div>}
      </dl>
      <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-stone-200 pt-4">
        <a className="btn" href={o.sourceUrl} target="_blank" rel="noreferrer">Ver fuente oficial</a>
        {o.status === "vigente" && o.closesAt && <FollowButton opportunityId={o.id} />}
        <VerifiedBadge date={o.verifiedAt} />
      </div>
    </article>
  );
}
