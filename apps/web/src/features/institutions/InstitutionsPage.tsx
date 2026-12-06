import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Banner } from "../../shared/ui/Banner";
import { Reveal } from "../../shared/ui/Reveal";
import { Skeleton } from "../../shared/ui/Skeleton";
import { INSTITUTION_TYPES } from "./types";

export function InstitutionsPage() {
  const list = useQuery({ queryKey: ["institutions"], queryFn: api.institutions });
  const [q, setQ] = useState("");
  const items = list.data?.items.filter((i) => `${i.name} ${i.city} ${INSTITUTION_TYPES[i.type]}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <div>
      <Banner tone="sky" title="¿Dónde puedo estudiar?" subtitle="Universidades, institutos y entidades que apoyan a los jóvenes.">
        <input className="input mt-0 max-w-md py-3 text-ink shadow-lg" aria-label="Buscar instituciones" placeholder="Buscar: UNSCH, instituto, Huamanga…" value={q} onChange={(e) => setQ(e.target.value)} />
      </Banner>
      {list.isError && <p className="mt-8 text-red-700">No se pudo cargar la lista.</p>}
      {items?.length === 0 && <p className="mt-8 rounded-xl bg-amber-50 p-4 text-stone-600">Aún no hay instituciones que coincidan.</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.isLoading && <Skeleton className="h-40" />}
        {items?.map((i, n) => (
          <Reveal key={i.id} delay={(n % 3) * 90} className="grid">
            <article className="card flex flex-col">
              <span className="chip w-fit">{INSTITUTION_TYPES[i.type]}</span>
              <h2 className="mt-2 font-bold">{i.name}</h2>
              <p className="text-sm text-stone-500">{i.city}</p>
              {i.description && <p className="mt-2 line-clamp-4 text-sm text-stone-600">{i.description}</p>}
              {i.website && <a className="mt-auto pt-3 text-sm font-semibold text-clay underline" href={i.website} target="_blank" rel="noreferrer">Ir a su página oficial</a>}
            </article>
          </Reveal>
        ))}
      </div>
    </div>
  );
}
