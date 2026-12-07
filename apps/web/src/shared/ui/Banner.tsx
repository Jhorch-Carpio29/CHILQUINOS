import type { ReactNode } from "react";
import { Bubbles } from "./Bubbles";

const TONES = {
  clay: "from-clay-dark via-clay to-orange-600",
  emerald: "from-emerald-900 via-emerald-700 to-teal-500",
  sky: "from-indigo-950 via-sky-800 to-cyan-600",
  indigo: "from-indigo-950 via-indigo-700 to-fuchsia-600",
};

/** Cabecera de color de las páginas públicas: cada sección tiene el suyo. */
export function Banner({ tone, title, subtitle, children }: { tone: keyof typeof TONES; title: string; subtitle: string; children?: ReactNode }) {
  return (
    <section className={`living-gradient relative overflow-hidden rounded-3xl bg-gradient-to-br ${TONES[tone]} px-6 py-10 text-white sm:px-10`}>
      <Bubbles />
      <div className="relative">
        <h1 className="rise text-3xl font-extrabold sm:text-4xl">{title}</h1>
        <p className="rise mt-2 max-w-xl text-white/85" style={{ animationDelay: "0.1s" }}>{subtitle}</p>
        {children && <div className="rise mt-5" style={{ animationDelay: "0.2s" }}>{children}</div>}
      </div>
    </section>
  );
}
