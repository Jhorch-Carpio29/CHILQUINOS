import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { PhotoPlace, SitePhoto } from "@chaski/contracts";
import { api } from "../../api/client";
import { Carousel } from "../../shared/ui/Carousel";
import { Icon } from "../../shared/ui/Icon";
import { Logo } from "../../shared/ui/Logo";
import { useFeedback } from "../../shared/ui/feedback";
import { useUploadPhotos } from "./useUploadPhotos";

const PLACES: Record<PhotoPlace, { label: string; key: string; max: number; list: typeof api.sitePhotos; preview: string; empty: string }> = {
  portada: { label: "Foto grande del inicio", key: "site-photos", max: 8, list: api.sitePhotos, preview: "Así se ve el carrusel del inicio", empty: "Aún no hay fotos: en el inicio se muestra un paisaje dibujado." },
  ingreso: { label: "Pantalla de ingreso", key: "login-photos", max: 4, list: api.loginPhotos, preview: "Así se ve junto al formulario de ingreso", empty: "Aún no subiste fotos para el ingreso: mientras tanto se usan las de la portada." },
  logo: { label: "Logo (icono pequeño)", key: "logo-photos", max: 4, list: api.logoPhotos, preview: "Así se ve junto al nombre", empty: "Aún no subiste una imagen: se muestra el dibujo de los cerros." },
};

const WHERE: Record<PhotoPlace, string> = {
  portada: "La foto grande de fondo al abrir la página.",
  ingreso: "La foto al lado del formulario para entrar.",
  logo: "El cuadrito pequeño junto al nombre Chaski, arriba.",
};

function PhotoRow({ photo, position, total, queryKey, square, onMove }: { photo: SitePhoto; position: number; total: number; queryKey: string; square: boolean; onMove: (step: number) => void }) {
  const qc = useQueryClient();
  const { toast, confirm } = useFeedback();
  const [caption, setCaption] = useState(photo.caption ?? "");
  const refresh = () => qc.invalidateQueries({ queryKey: [queryKey] });
  const onError = (e: Error) => toast(e.message, "error");
  const save = useMutation({ mutationFn: api.captionSitePhoto, onSuccess: () => { toast("Texto guardado."); refresh(); }, onError });
  const remove = useMutation({ mutationFn: api.removeSitePhoto, onSuccess: () => { toast("Foto retirada."); refresh(); }, onError });
  const ask = async () => {
    if (await confirm({ title: "¿Quitar esta foto?", text: "Dejará de verse en la página.", action: "Quitar", danger: true })) remove.mutate(photo.id);
  };

  return (
    <li className="card flex flex-wrap items-center gap-3">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-clay-soft text-sm font-bold text-clay">{position + 1}</span>
      <img src={photo.url} alt="" className={`h-20 rounded-xl object-cover ${square ? "w-20" : "w-32"}`} />
      {square ? <span className="flex-1" /> : <form className="flex min-w-48 flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); save.mutate({ id: photo.id, caption: caption || null }); }}>
        <input className="input mt-0" aria-label={`Texto de la foto ${position + 1}`} maxLength={120} placeholder="Texto: Plaza de Chilcas" value={caption} onChange={(e) => setCaption(e.target.value)} />
        {caption !== (photo.caption ?? "") && <button className="btn" disabled={save.isPending}>Guardar</button>}
      </form>}
      <div className="flex gap-1">
        <button className="btn-ghost px-3" aria-label="Mostrar antes" disabled={position === 0} onClick={() => onMove(-1)}>↑</button>
        <button className="btn-ghost px-3" aria-label="Mostrar después" disabled={position === total - 1} onClick={() => onMove(1)}>↓</button>
        <button className="btn-ghost text-red-700" onClick={() => void ask()}>Quitar</button>
      </div>
    </li>
  );
}

export function SiteAdmin() {
  const [place, setPlace] = useState<PhotoPlace>("portada");
  return (
    <div className="space-y-6">
      <div role="group" aria-label="Dónde se ven las fotos" className="grid gap-3 sm:grid-cols-3">
        {(Object.keys(PLACES) as PhotoPlace[]).map((p) => (
          <button key={p} type="button" aria-pressed={place === p} onClick={() => setPlace(p)} className={`cursor-pointer rounded-2xl border-2 p-4 text-left transition ${place === p ? "border-clay bg-clay-soft" : "border-stone-200 hover:border-clay/50"}`}>
            <span className="flex items-center justify-between gap-2 font-bold">{PLACES[p].label}{place === p && <Icon name="check" className="h-4 w-4 text-clay" />}</span>
            <span className="mt-1 block text-sm text-stone-600">{WHERE[p]}</span>
          </button>
        ))}
      </div>
      <PlacePhotos key={place} place={place} />
    </div>
  );
}

function PlacePhotos({ place }: { place: PhotoPlace }) {
  const info = PLACES[place];
  const qc = useQueryClient();
  const { toast } = useFeedback();
  const photos = useQuery({ queryKey: [info.key], queryFn: info.list });
  const upload = useUploadPhotos(place);
  const reorder = useMutation({
    mutationFn: api.orderSitePhotos,
    onSuccess: (data) => qc.setQueryData([info.key], data),
    onError: (e: Error) => toast(e.message, "error"),
  });
  const [over, setOver] = useState(false);
  const items = photos.data?.items ?? [];
  const free = info.max - items.length;

  const add = (list: FileList | null) => {
    const files = [...(list ?? [])].filter((f) => f.type.startsWith("image/"));
    if (!files.length) return;
    if (files.length > free) toast(`Solo caben ${free} foto(s) más.`, "error");
    if (free > 0) upload.mutate(files.slice(0, free));
  };
  const move = (from: number, step: number) => {
    const ids = items.map((p) => p.id);
    [ids[from], ids[from + step]] = [ids[from + step]!, ids[from]!];
    reorder.mutate(ids);
  };

  return (
    <div className="space-y-6">
      <label
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center gap-2 rounded-3xl border-2 border-dashed p-8 text-center transition ${over ? "border-clay bg-clay-soft" : "border-stone-300 hover:border-clay"}`}
      >
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-clay text-white"><Icon name="camera" className="h-7 w-7" /></span>
        <span className="text-lg font-bold">{upload.isPending ? "Subiendo…" : place === "logo" ? "Subir imagen del logo" : "Subir fotos reales"}</span>
        <span className="text-sm text-stone-600">Toca aquí o arrastra las fotos. Puedes elegir varias a la vez. {items.length} de {info.max} usadas.</span>
        <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={upload.isPending || free <= 0} onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
      </label>
      <p className="text-sm text-stone-500">
        {place === "logo"
          ? "Usa una imagen cuadrada (si no lo es, se recorta al centro). Con dos o más, cambian solas."
          : "Usa fotos horizontales de Chilcas, tomadas por ti o con permiso de quien las tomó. Si salen personas, pídeles permiso."}
      </p>

      {items.length > 0 ? (
        <>
          <section>
            <h2 className="mb-2 font-bold">{info.preview}</h2>
            {place === "logo" ? (
              <p className="card flex w-fit items-center gap-3 text-2xl font-bold"><Logo className="h-14 w-14" /> Chaski</p>
            ) : (
              <div className={`relative overflow-hidden rounded-3xl ${place === "ingreso" ? "h-96 max-w-sm" : "h-64 sm:h-80"}`}><Carousel photos={items} controls="bottom-4" /></div>
            )}
          </section>
          <section>
            <h2 className="mb-2 font-bold">{place === "logo" ? "Orden" : "Orden y textos"}</h2>
            <ul className="space-y-3">
              {items.map((p, i) => <PhotoRow key={p.id} queryKey={info.key} square={place === "logo"} photo={p} position={i} total={items.length} onMove={(step) => move(i, step)} />)}
            </ul>
          </section>
        </>
      ) : (
        <p className="rounded-xl bg-amber-50 p-4 text-sm">{info.empty}</p>
      )}
    </div>
  );
}
