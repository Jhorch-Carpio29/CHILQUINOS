/** Título de sección: antetítulo manuscrito y la parte clave en degradado. */
export function SectionTitle({ eyebrow, title, accent, text }: { eyebrow: string; title: string; accent: string; text?: string }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="font-script text-2xl text-amber-500">{eyebrow}</p>
      <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{title} <span className="gradient-text">{accent}</span></h2>
      {text && <p className="mt-2 text-stone-500">{text}</p>}
    </div>
  );
}
