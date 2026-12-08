import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MATERIAL_KINDS, type MaterialKind } from "@chaski/contracts";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { fileSize } from "../mentors/labels";
import { MATERIAL_KIND } from "./labels";

const plain = (v: string) => v.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

/** Todo el material abierto de todos los cursos, sin necesidad de cuenta. */
export function Library() {
  const query = useQuery({ queryKey: ["library"], queryFn: api.library });
  const [kind, setKind] = useState<MaterialKind | "">("");
  const [q, setQ] = useState("");
  if (query.isLoading) return <Skeleton />;
  const all = query.data?.items ?? [];
  const items = all.filter((m) => (!kind || m.kind === kind) && plain(`${m.title} ${m.courseTitle} ${m.category} ${m.description}`).includes(plain(q)));
  if (!all.length) return <p className="rounded-xl bg-amber-50 p-4">Pronto habrá libros, diapositivas y clases para descargar gratis.</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(["", ...MATERIAL_KINDS] as const).filter((k) => !k || all.some((m) => m.kind === k)).map((k) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-semibold transition ${kind === k ? "border-clay bg-clay text-white" : "border-stone-300 hover:border-clay"}`}>
            {k ? MATERIAL_KIND[k].label : `Todo (${all.length})`}
          </button>
        ))}
        <input className="input mt-0 max-w-xs" aria-label="Buscar material" placeholder="Buscar libro, clase o tema" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {items.length === 0 && <p className="text-stone-500">No hay material con esos filtros.</p>}
      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map((m) => (
          <li key={m.id} className="card flex items-start gap-3 p-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-clay-soft text-clay"><Icon name={MATERIAL_KIND[m.kind].icon} className="h-6 w-6" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-bold break-words">{m.title}</p>
              <p className="text-xs text-stone-500">{[MATERIAL_KIND[m.kind].label, m.size ? fileSize(m.size) : ""].filter(Boolean).join(" · ")}</p>
              <Link to="/cursos/$id" params={{ id: m.courseId }} className="text-xs font-semibold text-clay underline">{m.courseTitle}</Link>
              {m.description && <p className="mt-1 text-sm text-stone-600">{m.description}</p>}
              <a className="btn-ghost mt-3" href={m.url} target="_blank" rel="noreferrer noopener"><Icon name={m.isFile ? "download" : "arrow"} className="h-4 w-4" /> Abrir</a>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
