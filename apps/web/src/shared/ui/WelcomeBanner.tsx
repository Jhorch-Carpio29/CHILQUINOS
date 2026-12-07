import type { ReactNode } from "react";

/** Saludo de cada área, con el color propio de esa área. */
export function WelcomeBanner({ eyebrow, title, text, aside, children }: { eyebrow: string; title: string; text: string; aside?: ReactNode; children?: ReactNode }) {
  return (
    <section className="accent-bg relative overflow-hidden rounded-[1.5rem] p-6 text-white shadow-xl sm:p-8">
      <span className="bubble -right-10 -top-12 h-48 w-48 bg-white/15" />
      <span className="bubble -bottom-16 right-32 h-36 w-36 bg-white/10" style={{ animationDelay: "-4s" }} />
      <div className="relative flex flex-wrap items-center gap-5">
        <div className="min-w-0 flex-1 basis-64">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/75">{eyebrow}</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{title}</h1>
          <p className="mt-1 max-w-lg text-sm text-white/85">{text}</p>
          {children && <div className="mt-4 flex flex-wrap gap-2">{children}</div>}
        </div>
        {aside && <div className="hidden sm:block">{aside}</div>}
      </div>
    </section>
  );
}

export const bannerButton = "inline-flex items-center gap-2 rounded-xl bg-[#fff] px-4 py-2.5 text-sm font-semibold text-[#1f2544] shadow-sm transition hover:-translate-y-0.5";
export const bannerGhost = "inline-flex items-center gap-2 rounded-xl border border-white/50 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15";
