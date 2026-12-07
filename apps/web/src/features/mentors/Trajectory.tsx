import type { MentorDetails } from "@chaski/contracts";
import { Icon } from "../../shared/ui/Icon";
import { EXPERIENCE_LABEL, years } from "./labels";

/** Experiencia en línea de tiempo; la usan el perfil público y la revisión del panel. */
export function Experiences({ items }: { items: MentorDetails["experiences"] }) {
  const sorted = [...items].sort((a, b) => (b.to ?? 9999) - (a.to ?? 9999) || b.from - a.from);
  return (
    <ol className="space-y-4 border-l-2 border-stone-200 pl-5">
      {sorted.map((x, i) => (
        <li key={i} className="relative">
          <span aria-hidden="true" className="accent-bg absolute -left-[27px] top-1.5 h-3 w-3 rounded-full ring-4 ring-(--surface)" />
          <p className="font-bold">{x.title}</p>
          <p className="text-sm text-stone-500">{[EXPERIENCE_LABEL[x.kind], x.place, years(x.from, x.to)].filter(Boolean).join(" · ")}</p>
          {x.description && <p className="mt-1 whitespace-pre-line text-sm text-stone-700">{x.description}</p>}
        </li>
      ))}
    </ol>
  );
}

export function Achievements({ items }: { items: MentorDetails["achievements"] }) {
  return (
    <ul className="space-y-3">
      {items.map((a, i) => (
        <li key={i} className="flex gap-3">
          <Icon name="star" className="mt-0.5 h-5 w-5 shrink-0 text-clay" />
          <div>
            <p className="font-semibold">{a.title}</p>
            <p className="text-sm text-stone-500">{[a.place, a.year].filter(Boolean).join(" · ")}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
