import { useState } from "react";
import { formatDate } from "../../shared/dates";

interface Point { day: string; count: number }

const W = 600;
const H = 180;

/** Línea con área de una sola serie, con guía y valor al pasar el puntero o con el teclado. */
export function AreaChart({ data, unit }: { data: Point[]; unit: string }) {
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(4, ...data.map((d) => d.count));
  const x = (i: number) => (i / Math.max(1, data.length - 1)) * W;
  const y = (v: number) => H - (v / max) * (H - 12);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(d.count).toFixed(1)}`).join("");
  const point = active === null ? null : data[active]!;
  const left = active === null ? 0 : (x(active) / W) * 100;

  return (
    <figure className="mt-4">
      <div className="flex gap-2">
        <div aria-hidden="true" className="flex h-44 flex-col justify-between text-right text-[11px] text-stone-500 tabular-nums">
          <span>{max}</span><span>{Math.round(max / 2)}</span><span>0</span>
        </div>
        <div className="relative h-44 flex-1">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-full w-full overflow-visible" role="img" aria-label={`${unit} por día en los últimos ${data.length} días`}>
            {[0, 0.5, 1].map((f) => (
              <line key={f} x1="0" x2={W} y1={y(max * f)} y2={y(max * f)} stroke="var(--color-stone-200)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
            ))}
            <path d={`${line}L${W} ${H}L0 ${H}Z`} fill="var(--chart)" fillOpacity="0.12" />
            <path d={line} fill="none" stroke="var(--chart)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {point && (
            <>
              <span className="pointer-events-none absolute inset-y-0 w-px bg-stone-300" style={{ left: `${left}%` }} />
              <span className="pointer-events-none absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-[var(--surface)]" style={{ left: `${left}%`, top: `${(y(point.count) / H) * 100}%`, background: "var(--chart)" }} />
              <span className="pointer-events-none absolute -top-2 z-10 whitespace-nowrap rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs shadow-lg" style={{ left: `${left}%`, transform: `translateX(-${left}%)` }}>
                <strong className="tabular-nums">{point.count}</strong> {unit} · {formatDate(point.day)}
              </span>
            </>
          )}
          {/* Franjas anchas para que sea fácil apuntar a cada día. */}
          <div className="absolute inset-0 flex" onMouseLeave={() => setActive(null)}>
            {data.map((d, i) => (
              <button key={d.day} type="button" className="h-full flex-1 cursor-crosshair" aria-label={`${formatDate(d.day)}: ${d.count} ${unit}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)} />
            ))}
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="ml-6 mt-1 flex justify-between text-[11px] text-stone-500">
        <span>{formatDate(data[0]!.day)}</span><span>{formatDate(data[Math.floor(data.length / 2)]!.day)}</span><span>Hoy</span>
      </div>
    </figure>
  );
}

/** Barras horizontales ordenadas: cada fila lleva su nombre y su número, sin depender del color. */
export function BarList({ items, empty }: { items: { label: string; count: number }[]; empty: string }) {
  const sorted = [...items].sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...sorted.map((i) => i.count));
  if (!sorted.length) return <p className="mt-3 text-sm text-stone-500">{empty}</p>;
  return (
    <ul className="mt-4 space-y-3">
      {sorted.map((i) => (
        <li key={i.label} title={`${i.label}: ${i.count}`}>
          <div className="flex justify-between text-sm"><span className="font-semibold">{i.label}</span><span className="text-stone-600 tabular-nums">{i.count}</span></div>
          <div className="mt-1 h-2 rounded-full bg-stone-100">
            <div className="h-2 rounded-full" style={{ width: `${(i.count / max) * 100}%`, background: "var(--chart)" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
