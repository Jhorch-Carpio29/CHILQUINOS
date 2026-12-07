import { useRef, useState } from "react";
import type { GalleryItem } from "@chaski/contracts";
import { Icon } from "../../shared/ui/Icon";

/** Miniatura de una foto o un video. */
export function Thumb({ item }: { item: GalleryItem }) {
  if (item.kind === "video") return <video src={`${item.url}#t=0.5`} muted playsInline preload="metadata" className="h-full w-full object-cover" />;
  return <img src={item.poster ?? item.url} alt={item.caption ?? "Chilcas"} loading="lazy" className="h-full w-full object-cover" />;
}

/** Mosaico del distrito; al tocar se abre en grande y se pasa con las flechas. */
export function Gallery({ items }: { items: GalleryItem[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);
  const current = index === null ? null : items[index];
  const open = (i: number) => { setIndex(i); dialog.current?.showModal(); };
  const move = (step: number) => setIndex((i) => (i === null ? i : (i + step + items.length) % items.length));
  const round = "flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-2xl text-white hover:bg-white/30";

  return (
    <>
      <div className="grid auto-rows-40 grid-cols-2 gap-3 sm:auto-rows-48 md:grid-cols-4">
        {items.map((item, i) => (
          <button
            key={item.id}
            type="button"
            onClick={() => open(i)}
            aria-label={`Abrir ${item.caption ?? (item.kind === "foto" ? "foto" : "video")}`}
            className={`group relative cursor-pointer overflow-hidden rounded-3xl ${i === 0 ? "col-span-2 row-span-2" : ""}`}
          >
            <div className="h-full w-full transition duration-500 group-hover:scale-110"><Thumb item={item} /></div>
            {item.kind !== "foto" && (
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur transition group-hover:scale-110"><Icon name="play" className="h-6 w-6" /></span>
              </span>
            )}
            {item.caption && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 pt-8 text-left text-sm font-semibold text-white">{item.caption}</span>}
          </button>
        ))}
      </div>

      <dialog
        ref={dialog}
        onClose={() => setIndex(null)}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        onKeyDown={(e) => { if (e.key === "ArrowRight") move(1); if (e.key === "ArrowLeft") move(-1); }}
        className="m-auto w-[min(64rem,calc(100vw-1rem))] max-w-none overflow-visible bg-transparent p-0 backdrop:bg-black/90"
      >
        {current && (
          <figure>
            {current.kind === "foto" && <img src={current.url} alt={current.caption ?? "Chilcas"} className="mx-auto max-h-[75vh] rounded-2xl object-contain" />}
            {current.kind === "video" && <video key={current.id} src={current.url} controls autoPlay playsInline className="mx-auto max-h-[75vh] w-full rounded-2xl bg-black" />}
            {current.kind === "youtube" && <iframe key={current.id} src={current.url} title={current.caption ?? "Video de Chilcas"} className="aspect-video w-full rounded-2xl bg-black" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen />}
            <figcaption className="mt-3 flex items-center justify-between gap-3 text-white">
              <button type="button" className={round} aria-label="Anterior" onClick={() => move(-1)}>‹</button>
              <span className="min-w-0 flex-1 text-center text-sm">{current.caption}</span>
              <button type="button" className={round} aria-label="Siguiente" onClick={() => move(1)}>›</button>
              <button type="button" className={round} aria-label="Cerrar" onClick={() => dialog.current?.close()}><Icon name="close" /></button>
            </figcaption>
          </figure>
        )}
      </dialog>
    </>
  );
}
