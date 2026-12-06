/** Siluetas mientras llegan los datos: la página no salta al cargar. */
export function Skeleton({ count = 3, className = "h-28" }: { count?: number; className?: string }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={`animate-pulse rounded-2xl bg-stone-200/70 motion-reduce:animate-none ${className}`} />
      ))}
      <span className="sr-only" role="status">Cargando…</span>
    </>
  );
}
