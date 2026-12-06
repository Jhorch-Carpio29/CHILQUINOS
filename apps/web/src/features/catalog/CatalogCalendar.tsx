import { Link } from "@tanstack/react-router";
import type { Opportunity } from "@chaski/contracts";
import { closingLabel } from "../../shared/dates";

const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Setiembre", "Octubre", "Noviembre", "Diciembre"];

/** Las convocatorias ordenadas por la fecha en que cierran, agrupadas por mes. */
export function CatalogCalendar({ items }: { items: Opportunity[] }) {
  const months = new Map<string, Opportunity[]>();
  const sorted = [...items].sort((a, b) => (a.closesAt ?? "9999").localeCompare(b.closesAt ?? "9999"));
  for (const o of sorted) {
    const key = o.closesAt?.slice(0, 7) ?? "";
    months.set(key, [...(months.get(key) ?? []), o]);
  }
  return (
    <div className="mt-6 space-y-8">
      {[...months].map(([key, list]) => (
        <section key={key}>
          <h2 className="text-lg font-bold">{key ? `Cierran en ${MONTHS[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}` : "Sin fecha de cierre"}</h2>
          <ul className="mt-3 space-y-2">
            {list.map((o) => (
              <li key={o.id}>
                <Link to="/convocatorias/$id" params={{ id: o.id }} className="card-link flex items-center gap-4 p-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-clay-soft text-xl font-extrabold text-clay">
                    {o.closesAt ? Number(o.closesAt.slice(8, 10)) : "∞"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{o.title}</span>
                    <span className={`text-sm ${o.closesAt && closingLabel(o.closesAt).urgent ? "font-semibold text-red-700" : "text-stone-500"}`}>
                      {o.closesAt ? closingLabel(o.closesAt).text : "Revisa la fuente oficial"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
