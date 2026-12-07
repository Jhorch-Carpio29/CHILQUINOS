import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { useFeedback } from "../../shared/ui/feedback";
import { toFittedJpeg } from "../account/resizeImage";

const MAX = 8;

export function SiteAdmin() {
  const qc = useQueryClient();
  const { toast, confirm } = useFeedback();
  const photos = useQuery({ queryKey: ["site-photos"], queryFn: api.sitePhotos });
  const [caption, setCaption] = useState("");
  const picker = useRef<HTMLInputElement>(null);
  const refresh = () => qc.invalidateQueries({ queryKey: ["site-photos"] });
  const onError = (e: Error) => toast(e.message, "error");

  const add = useMutation({
    mutationFn: async (file: File) => api.addSitePhoto(await toFittedJpeg(file, 1600), caption),
    onSuccess: () => { toast("Foto publicada en el inicio."); setCaption(""); refresh(); },
    onError,
  });
  const remove = useMutation({ mutationFn: api.removeSitePhoto, onSuccess: () => { toast("Foto retirada."); refresh(); }, onError });
  const ask = async (id: string) => {
    if (await confirm({ title: "¿Quitar esta foto?", text: "Dejará de verse en la página de inicio.", action: "Quitar", danger: true })) remove.mutate(id);
  };

  const count = photos.data?.items.length ?? 0;
  return (
    <div className="space-y-6">
      <section className="card space-y-4">
        <p className="text-sm text-stone-600">
          Estas fotos aparecen como portada de la página de inicio. Usa fotos <strong>horizontales</strong> de Chilcas tomadas por ti
          o con permiso de quien las tomó. Si salen personas, pídeles permiso antes. Mientras no haya fotos se muestra un dibujo.
        </p>
        <label className="label">Texto de la foto (opcional)
          <input className="input" maxLength={120} placeholder="Plaza de Chilcas" value={caption} onChange={(e) => setCaption(e.target.value)} />
        </label>
        <button type="button" className="btn" disabled={add.isPending || count >= MAX} onClick={() => picker.current?.click()}>
          <Icon name="camera" className="h-4 w-4" /> {add.isPending ? "Subiendo…" : "Subir foto"}
        </button>
        <span className="ml-3 text-sm text-stone-500">{count} de {MAX}</span>
        <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) add.mutate(f); e.target.value = ""; }} />
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {photos.data?.items.map((p) => (
          <figure key={p.id} className="card overflow-hidden p-0">
            <img src={p.url} alt={p.caption ?? "Foto de portada"} className="h-44 w-full object-cover" />
            <figcaption className="flex items-center justify-between gap-3 p-3 text-sm">
              <span className="min-w-0 truncate">{p.caption ?? "Sin texto"}</span>
              <button className="btn-ghost text-red-700" onClick={() => void ask(p.id)}>Quitar</button>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
