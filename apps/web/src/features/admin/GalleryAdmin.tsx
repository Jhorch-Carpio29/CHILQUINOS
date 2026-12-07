import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { GalleryItem } from "@chaski/contracts";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { useFeedback } from "../../shared/ui/feedback";
import { Thumb } from "../site/Gallery";

const MAX_VIDEO = 40 * 1024 * 1024;

function Row({ item, position, total, onMove }: { item: GalleryItem; position: number; total: number; onMove: (step: number) => void }) {
  const qc = useQueryClient();
  const { toast, confirm } = useFeedback();
  const [caption, setCaption] = useState(item.caption ?? "");
  const refresh = () => qc.invalidateQueries({ queryKey: ["gallery"] });
  const onError = (e: Error) => toast(e.message, "error");
  const save = useMutation({ mutationFn: api.captionGallery, onSuccess: () => { toast("Texto guardado."); refresh(); }, onError });
  const remove = useMutation({ mutationFn: api.removeGallery, onSuccess: () => { toast("Retirado."); refresh(); }, onError });

  return (
    <li className="card flex flex-wrap items-center gap-3">
      <div className="h-20 w-32 overflow-hidden rounded-xl"><Thumb item={item} /></div>
      <form className="flex min-w-48 flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); save.mutate({ id: item.id, caption: caption || null }); }}>
        <input className="input mt-0" aria-label={`Texto del elemento ${position + 1}`} maxLength={120} placeholder="Texto: Plaza de Chilcas" value={caption} onChange={(e) => setCaption(e.target.value)} />
        {caption !== (item.caption ?? "") && <button className="btn" disabled={save.isPending}>Guardar</button>}
      </form>
      <div className="flex gap-1">
        <button type="button" className="btn-ghost px-3" aria-label="Mostrar antes" disabled={position === 0} onClick={() => onMove(-1)}>↑</button>
        <button type="button" className="btn-ghost px-3" aria-label="Mostrar después" disabled={position === total - 1} onClick={() => onMove(1)}>↓</button>
        <button type="button" className="btn-ghost text-red-700" onClick={async () => { if (await confirm({ title: "¿Quitar de la galería?", text: "Dejará de verse en la página.", action: "Quitar", danger: true })) remove.mutate(item.id); }}>Quitar</button>
      </div>
    </li>
  );
}

/** Fotos y videos del distrito: la sección "Nuestra tierra" del inicio. */
export function GalleryAdmin() {
  const qc = useQueryClient();
  const { toast } = useFeedback();
  const gallery = useQuery({ queryKey: ["gallery"], queryFn: api.gallery });
  const [link, setLink] = useState("");
  const [caption, setCaption] = useState("");
  const onError = (e: Error) => toast(e.message, "error");
  const refresh = () => qc.invalidateQueries({ queryKey: ["gallery"] });
  const upload = useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) await api.addGalleryFile(file);
    },
    onSuccess: () => toast("Agregado a Nuestra tierra."),
    onError,
    onSettled: refresh,
  });
  const addLink = useMutation({ mutationFn: api.addGalleryLink, onSuccess: () => { toast("Video agregado."); setLink(""); setCaption(""); refresh(); }, onError });
  const reorder = useMutation({ mutationFn: api.orderGallery, onSuccess: (data) => qc.setQueryData(["gallery"], data), onError });
  if (gallery.isLoading) return <Skeleton />;
  const items = gallery.data?.items ?? [];

  const add = (list: FileList | null) => {
    const files = [...(list ?? [])];
    const big = files.find((f) => f.type.startsWith("video/") && f.size > MAX_VIDEO);
    if (big) toast(`"${big.name}" pasa de 40 MB. Súbelo a YouTube y pega el enlace.`, "error");
    const ok = files.filter((f) => f.type.startsWith("image/") || (f.type.startsWith("video/") && f.size <= MAX_VIDEO));
    if (ok.length) upload.mutate(ok);
  };
  const move = (from: number, step: number) => {
    const ids = items.map((p) => p.id);
    [ids[from], ids[from + step]] = [ids[from + step]!, ids[from]!];
    reorder.mutate(ids);
  };

  return (
    <div className="space-y-6">
      <p className="rounded-xl bg-amber-50 p-3 text-sm">Esto aparece en <strong>Nuestra tierra</strong>, más abajo en el inicio. No cambia la foto grande de la portada.</p>
      <div className="grid gap-4 lg:grid-cols-2">
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }}
          className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-stone-300 p-8 text-center transition hover:border-clay"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-clay text-white"><Icon name="camera" className="h-7 w-7" /></span>
          <span className="text-lg font-bold">{upload.isPending ? "Subiendo…" : "Subir fotos o videos"}</span>
          <span className="text-sm text-stone-600">Fotos y videos MP4 de hasta 40 MB. Puedes elegir varios.</span>
          <input type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" className="sr-only" disabled={upload.isPending} onChange={(e) => { add(e.target.files); e.target.value = ""; }} />
        </label>
        <form className="card space-y-3" onSubmit={(e) => { e.preventDefault(); addLink.mutate({ url: link.trim(), caption: caption || null }); }}>
          <h2 className="flex items-center gap-2 font-bold"><Icon name="play" className="h-5 w-5 text-clay" /> Video de YouTube</h2>
          <label className="label">Enlace
            <input className="input" type="url" required placeholder="https://youtu.be/…" value={link} onChange={(e) => setLink(e.target.value)} />
          </label>
          <label className="label">Texto (opcional)
            <input className="input" maxLength={120} value={caption} onChange={(e) => setCaption(e.target.value)} />
          </label>
          <button className="btn w-full" disabled={addLink.isPending}>Agregar video</button>
          <p className="text-xs text-stone-500">Es lo mejor para videos largos: no gasta tu almacenamiento.</p>
        </form>
      </div>
      <p className="text-sm text-stone-500">Si salen personas, pídeles permiso; si son menores, también a sus padres.</p>
      {items.length === 0 ? <p className="text-sm text-stone-500">Todavía no hay nada en la galería.</p> : (
        <ul className="space-y-3">
          {items.map((item, i) => <Row key={item.id} item={item} position={i} total={items.length} onMove={(step) => move(i, step)} />)}
        </ul>
      )}
    </div>
  );
}
