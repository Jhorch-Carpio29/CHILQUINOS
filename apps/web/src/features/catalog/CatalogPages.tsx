import { useState } from "react";
import { Link, useNavigate, useParams, useSearch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { Opportunity, OpportunityKind } from "@chaski/contracts";
import { api } from "../../api/client";
import { FollowButton } from "../notifications/FollowButton";
import { Banner } from "../../shared/ui/Banner";
import { Reveal } from "../../shared/ui/Reveal";
import { closingLabel, formatDate } from "../../shared/dates";
import { Skeleton } from "../../shared/ui/Skeleton";
import { Icon } from "../../shared/ui/Icon";
import { useFeedback } from "../../shared/ui/feedback";
import { CatalogCalendar } from "./CatalogCalendar";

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
      {o.imageUrl && <img src={o.imageUrl} alt="" loading="lazy" className="-mx-5 -mt-5 mb-4 h-44 w-[calc(100%+2.5rem)] max-w-none object-cover object-top" />}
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
  // El filtro vive en la dirección: se puede compartir y funciona el botón "atrás".
  const { tipo } = useSearch({ from: "/convocatorias" });
  const navigate = useNavigate();
  const kind = tipo ?? "";
  const setKind = (value: OpportunityKind | "") => void navigate({ to: "/convocatorias", search: value ? { tipo: value } : {}, replace: true });
  const [q, setQ] = useState("");
  const [includeClosed, setIncludeClosed] = useState(false);
  const [view, setView] = useState<"tarjetas" | "fechas">("tarjetas");
  const query = useQuery({
    queryKey: ["opportunities", kind, q, includeClosed],
    queryFn: () => api.opportunities({ kind: kind || undefined, q: q || undefined, includeClosed: includeClosed || undefined }),
  });

  return (
    <div>
      <Banner tone="clay" title="Convocatorias y becas" subtitle="Cada dato muestra su fuente oficial y cuándo fue verificado.">
        <input className="input mt-0 max-w-md py-3 text-ink shadow-lg" aria-label="Buscar convocatorias" placeholder="Buscar: Beca 18, UNSCH, enfermería…" value={q} onChange={(e) => setQ(e.target.value)} />
      </Banner>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {KINDS.map((k) => (
            <button key={k.value} onClick={() => setKind(k.value)} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${kind === k.value ? "bg-clay text-white" : "bg-white ring-1 ring-stone-300 hover:bg-amber-50"}`}>
              {k.label}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Forma de ver" className="flex rounded-full bg-white p-1 ring-1 ring-stone-300">
          {(["tarjetas", "fechas"] as const).map((v) => (
            <button key={v} aria-pressed={view === v} onClick={() => setView(v)} className={`cursor-pointer rounded-full px-3 py-1 text-sm font-semibold ${view === v ? "bg-ink text-white" : "text-stone-600"}`}>
              {v === "tarjetas" ? "Tarjetas" : "Por fecha"}
            </button>
          ))}
        </div>
      </div>
      <label className="mt-3 flex w-fit items-center gap-2 text-sm text-stone-600">
        <input type="checkbox" checked={includeClosed} onChange={(e) => setIncludeClosed(e.target.checked)} />
        Mostrar también las cerradas
      </label>
      {query.isError && <p className="mt-8 text-red-700">No se pudo cargar el catálogo.</p>}
      {query.data && query.data.items.length === 0 && (
        <p className="mt-8 rounded-xl bg-amber-50 p-4 text-stone-600">Aún no hay convocatorias con esos filtros.</p>
      )}
      {view === "fechas" && query.data ? (
        <CatalogCalendar items={query.data.items} />
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {query.isLoading && <Skeleton className="h-56" />}
          {query.data?.items.map((o, i) => <Reveal key={o.id} delay={(i % 3) * 90} className="grid"><OpportunityCard o={o} /></Reveal>)}
        </div>
      )}
    </div>
  );
}

export function CatalogDetail() {
  const { id } = useParams({ from: "/convocatorias/$id" });
  const { toast } = useFeedback();
  const { data: o, isLoading, isError } = useQuery({ queryKey: ["opportunity", id], queryFn: () => api.opportunity(id) });
  if (isLoading) return <div className="mx-auto max-w-3xl"><Skeleton count={1} className="h-96" /></div>;
  if (isError || !o) return <p className="text-red-700">No encontramos esta convocatoria.</p>;
  const share = async () => {
    const url = window.location.href;
    if (navigator.share) return navigator.share({ title: o.title, url }).catch(() => undefined);
    await navigator.clipboard.writeText(url).then(() => toast("Enlace copiado."), () => toast("No se pudo copiar el enlace.", "error"));
  };
  return (
    <article className="card mx-auto max-w-3xl sm:p-8">
      <Link to="/convocatorias" className="text-sm text-clay underline">← Volver</Link>
      <div className="mt-3 flex items-center gap-2"><span className="chip capitalize">{o.kind}</span>{o.status === "cerrada" && <span className="chip bg-stone-200">Cerrada</span>}</div>
      <h1 className="mt-2 text-2xl font-extrabold">{o.title}</h1>
      {o.imageUrl && (
        <a href={o.imageUrl} target="_blank" rel="noreferrer" className="mt-4 block rounded-2xl bg-stone-100" title="Ver la imagen completa">
          <img src={o.imageUrl} alt={`Afiche de ${o.title}`} className="mx-auto max-h-[32rem] rounded-2xl object-contain" />
        </a>
      )}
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
        <button className="btn-ghost" onClick={() => void share()}><Icon name="share" className="h-4 w-4" /> Compartir</button>
        <VerifiedBadge date={o.verifiedAt} />
      </div>
    </article>
  );
}
