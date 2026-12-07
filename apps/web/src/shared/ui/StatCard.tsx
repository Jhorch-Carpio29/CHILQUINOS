import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export type Tone = "naranja" | "azul" | "verde" | "violeta" | "rosa";
const TONES: Record<Tone, string> = { naranja: "#ea6a1f", azul: "#2490e8", verde: "#17a673", violeta: "#7664f0", rosa: "#ee4f84" };

/** Cifra destacada con icono en anillo y barra de color. */
export function StatCard({ icon, value, label, hint, tone }: { icon: IconName; value: ReactNode; label: string; hint?: string; tone: Tone }) {
  const color = TONES[tone];
  return (
    <span className="card relative flex h-full items-center gap-3 overflow-hidden p-4">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4" style={{ borderColor: `${color}33`, borderTopColor: color, color }}>
        <Icon name={icon} className="h-6 w-6" />
      </span>
      <span className="min-w-0">
        <span className="block text-2xl font-bold leading-tight">{value}</span>
        <span className="block text-sm font-medium text-stone-600">{label}</span>
        {hint && <span className="block text-xs text-stone-500">{hint}</span>}
      </span>
      <span aria-hidden="true" className="absolute bottom-0 left-1/2 h-1.5 w-14 -translate-x-1/2 rounded-t-full" style={{ background: color }} />
    </span>
  );
}
