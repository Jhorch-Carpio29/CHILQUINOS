import { Link } from "@tanstack/react-router";
import type { Mentor } from "@chaski/contracts";
import { Avatar } from "../../shared/ui/Avatar";
import { Icon } from "../../shared/ui/Icon";
import { SITUATION_LABEL } from "./situation";

/** Tarjeta pública de un mentor; la usan el listado y el inicio. */
export function MentorCard({ m }: { m: Mentor }) {
  return (
    <Link to="/mentores/$id" params={{ id: m.id }} data-role="mentor" className="card-link flex h-full flex-col overflow-hidden p-0 text-left">
      <div className="accent-bg relative h-20">
        {m.featured && <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-300 px-2.5 py-1 text-xs font-bold text-amber-950"><Icon name="star" className="h-3.5 w-3.5" /> Destacado</span>}
      </div>
      <div className="flex flex-1 flex-col px-5 pb-5">
        <Avatar src={m.photoUrl} name={m.displayName} size="lg" className="relative -mt-14 ring-4 ring-(--surface)" />
        <h3 className="mt-3 flex items-center gap-1.5 text-lg font-bold">
          <span className="min-w-0 truncate">{m.displayName}</span>
          <span title="Perfil revisado"><Icon name="shield" className="h-4 w-4 text-clay" /></span>
        </h3>
        <p className="text-sm font-semibold text-clay">{m.career}</p>
        <p className="text-xs text-stone-500">{m.institution} · {m.city}</p>
        {m.situation && <p className="mt-1 text-xs text-stone-500">{SITUATION_LABEL[m.situation]}</p>}
        {m.verifiedStudies && <p className="mt-2 inline-flex w-fit items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900"><Icon name="check" className="h-3.5 w-3.5" /> Estudios verificados</p>}
        {m.details.headline && <p className="mt-2 line-clamp-2 text-sm text-stone-600">{m.details.headline}</p>}
        <div className="mt-3 flex flex-wrap gap-1">{m.helpsWith.slice(0, 3).map((h) => <span key={h} className="chip">{h}</span>)}</div>
        <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-clay">Ver perfil <Icon name="arrow" className="h-4 w-4" /></span>
      </div>
    </Link>
  );
}
