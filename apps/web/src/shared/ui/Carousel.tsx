import { useEffect, useRef, useState } from "react";
import type { SitePhoto } from "@chaski/contracts";

/**
 * Carrusel de fotos: avanza solo, se detiene al pasar el puntero o con el botón de pausa,
 * y se maneja con flechas, puntos o deslizando el dedo. Ocupa todo su contenedor.
 */
export function Carousel({ photos, controls = "bottom-24", caption = "right-4 top-4 sm:right-8" }: { photos: SitePhoto[]; controls?: string; caption?: string }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [hover, setHover] = useState(false);
  const touch = useRef(0);
  const count = photos.length;
  const current = count ? index % count : 0;
  const move = (step: number) => setIndex((current + step + count) % count);

  useEffect(() => {
    if (count < 2 || paused || hover) return;
    const timer = setTimeout(() => setIndex((current + 1) % count), 6000);
    return () => clearTimeout(timer);
  }, [count, paused, hover, current]);

  const round = "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-black/45 text-xl text-white backdrop-blur transition hover:bg-black/70";
  return (
    <div
      className="absolute inset-0"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onTouchStart={(e) => (touch.current = e.touches[0]!.clientX)}
      onTouchEnd={(e) => {
        const moved = e.changedTouches[0]!.clientX - touch.current;
        if (count > 1 && Math.abs(moved) > 50) move(moved < 0 ? 1 : -1);
      }}
    >
      {photos.map((p, i) => (
        <img
          key={p.id}
          src={p.url}
          alt={i === current ? (p.caption ?? "Foto de Chilcas") : ""}
          className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[1400ms] motion-reduce:transition-none ${i === current ? "scale-105 opacity-100" : "scale-100 opacity-0"}`}
        />
      ))}
      {count > 1 && (
        <div className={`absolute right-4 z-20 flex items-center gap-2 sm:right-8 ${controls}`}>
          <button type="button" className={round} aria-label="Foto anterior" onClick={() => move(-1)}>‹</button>
          <button type="button" className={`${round} text-xs`} aria-label={paused ? "Reanudar carrusel" : "Pausar carrusel"} onClick={() => setPaused((v) => !v)}>{paused ? "▶" : "❚❚"}</button>
          <button type="button" className={round} aria-label="Foto siguiente" onClick={() => move(1)}>›</button>
          <div className="ml-2 hidden gap-1.5 sm:flex">
            {photos.map((p, i) => (
              <button key={p.id} type="button" aria-label={`Ver foto ${i + 1}`} aria-pressed={i === current} onClick={() => setIndex(i)} className={`h-2.5 cursor-pointer rounded-full transition-all ${i === current ? "w-7 bg-[#fff]" : "w-2.5 bg-white/50"}`} />
            ))}
          </div>
        </div>
      )}
      {photos[current]?.caption && <p className={`absolute z-20 max-w-[55%] truncate rounded-full bg-black/45 px-3 py-1 text-xs text-white ${caption}`}>{photos[current].caption}</p>}
    </div>
  );
}
