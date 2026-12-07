import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Opportunity, OpportunityInput } from "@chaski/contracts";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { formatDate } from "../../shared/dates";
import { toFittedJpeg } from "../account/resizeImage";
import { useFeedback } from "../../shared/ui/feedback";

const EMPTY: OpportunityInput = {
  kind: "beca", title: "", summary: "", requirements: null, institutionId: null, city: null,
  costPenPerMonth: null, opensAt: null, closesAt: null, sourceUrl: "",
};

const toInput = (o: Opportunity): OpportunityInput => ({
  kind: o.kind, title: o.title, summary: o.summary, requirements: o.requirements, institutionId: o.institutionId, city: o.city,
  costPenPerMonth: o.costPenPerMonth, opensAt: o.opensAt, closesAt: o.closesAt, sourceUrl: o.sourceUrl,
});

export function OpportunitiesAdmin() {
  const qc = useQueryClient();
  const { toast, confirm } = useFeedback();
  const institutions = useQuery({ queryKey: ["institutions"], queryFn: api.institutions });
  const list = useQuery({ queryKey: ["opportunities", "admin"], queryFn: () => api.opportunities({ includeClosed: true }) });
  const [form, setForm] = useState<OpportunityInput>(EMPTY);
  const [editing, setEditing] = useState<Opportunity | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | Opportunity["status"]>("");

  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["opportunities"] });
    qc.invalidateQueries({ queryKey: ["opportunity"] });
  };
  const reset = () => { setEditing(null); setForm(EMPTY); setFile(null); save.reset(); };

  const save = useMutation({
    mutationFn: async () => {
      // La imagen se prepara antes de guardar: si no sirve, no queda una convocatoria a medias.
      const image = file ? await toFittedJpeg(file) : null;
      const saved = editing ? await api.updateOpportunity({ id: editing.id, body: form }) : await api.createOpportunity(form);
      // Si la imagen falla, se sigue editando la ya creada y no se duplica al reintentar.
      setEditing(saved);
      if (image) await api.uploadCover(saved.id, image);
    },
    onSuccess: () => { setEditing(null); setForm(EMPTY); setFile(null); toast("Convocatoria guardada."); },
    onSettled: refresh,
  });
  const removeImage = useMutation({ mutationFn: api.removeCover, onSuccess: (o) => { setEditing(o); refresh(); } });
  const del = useMutation({ mutationFn: api.deleteOpportunity, onSuccess: () => { toast("Convocatoria eliminada."); refresh(); }, onError: (e: Error) => toast(e.message, "error") });
  const announce = useMutation({
    mutationFn: api.announce,
    onSuccess: (r) => toast(`Avisos creados: ${r.notified}. Correos en cola: ${r.emails}.`),
    onError: (e: Error) => toast(e.message, "error"),
  });
  const askAnnounce = async (o: Opportunity) => {
    if (await confirm({ title: "¿Avisar a los estudiantes?", text: `Se avisará sobre "${o.title}" a todos los registrados como estudiante.`, action: "Enviar aviso" })) announce.mutate(o.id);
  };
  const askDelete = async (o: Opportunity) => {
    if (!(await confirm({ title: "¿Eliminar la convocatoria?", text: `"${o.title}" dejará de verse. No se puede deshacer.`, action: "Eliminar", danger: true }))) return;
    if (editing?.id === o.id) reset();
    del.mutate(o.id);
  };
  const set = <K extends keyof OpportunityInput>(k: K, v: OpportunityInput[K]) => setForm((f) => ({ ...f, [k]: v }));
  const image = preview ?? editing?.imageUrl ?? null;

  return (
    <section className="space-y-6">
      <form className="card grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <h2 className="text-lg font-bold sm:col-span-2">{editing ? "Editar convocatoria" : "Nueva convocatoria"}</h2>

        <div className="sm:col-span-2">
          <span className="label">Afiche o imagen (opcional)</span>
          <button type="button" onClick={() => picker.current?.click()} className="mt-1 flex w-full cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 p-4 text-sm text-stone-500 hover:border-clay hover:text-clay">
            {image ? <img src={image} alt="Vista previa del afiche" className="max-h-64 rounded-xl object-contain" /> : <Icon name="camera" className="h-8 w-8" />}
            <span className="font-semibold">{image ? "Cambiar imagen" : "Elegir imagen JPG o PNG"}</span>
          </button>
          <input ref={picker} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { setFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
          {file && <button type="button" className="mt-1 cursor-pointer text-sm text-stone-500 underline" onClick={() => setFile(null)}>Descartar la imagen elegida</button>}
          {!file && editing?.imageUrl && <button type="button" className="mt-1 cursor-pointer text-sm text-red-700 underline" disabled={removeImage.isPending} onClick={() => removeImage.mutate(editing.id)}>Quitar imagen</button>}
        </div>

        <label className="label">Tipo
          <select className="input" value={form.kind} onChange={(e) => set("kind", e.target.value as OpportunityInput["kind"])}>
            <option value="beca">Beca</option><option value="admision">Admisión</option><option value="curso">Curso</option><option value="programa">Programa</option>
          </select>
        </label>
        <label className="label">Título
          <input className="input" required minLength={3} maxLength={200} value={form.title} onChange={(e) => set("title", e.target.value)} />
        </label>
        <label className="label sm:col-span-2">Resumen
          <textarea className="input min-h-20" required maxLength={2000} value={form.summary} onChange={(e) => set("summary", e.target.value)} />
        </label>
        <label className="label sm:col-span-2">Requisitos (uno por línea)
          <textarea className="input min-h-20" maxLength={4000} value={form.requirements ?? ""} onChange={(e) => set("requirements", e.target.value || null)} />
        </label>
        <label className="label sm:col-span-2">Institución (opcional)
          <select className="input" value={form.institutionId ?? ""} onChange={(e) => set("institutionId", e.target.value || null)}>
            <option value="">Sin institución</option>
            {institutions.data?.items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </label>
        <label className="label">Ciudad
          <input className="input" maxLength={80} value={form.city ?? ""} onChange={(e) => set("city", e.target.value || null)} />
        </label>
        <label className="label">Costo mensual en S/ (vacío si no es mensual)
          <input className="input" type="number" min={0} value={form.costPenPerMonth ?? ""} onChange={(e) => set("costPenPerMonth", e.target.value === "" ? null : Number(e.target.value))} />
        </label>
        <label className="label">Abre
          <input className="input" type="date" value={form.opensAt ?? ""} onChange={(e) => set("opensAt", e.target.value || null)} />
        </label>
        <label className="label">Cierra
          <input className="input" type="date" min={form.opensAt ?? undefined} value={form.closesAt ?? ""} onChange={(e) => set("closesAt", e.target.value || null)} />
        </label>
        <label className="label sm:col-span-2">Fuente oficial
          <input className="input" required type="url" placeholder="https://…" value={form.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} />
        </label>
        {save.isError && <p role="alert" className="text-sm text-red-700 sm:col-span-2">{save.error.message}</p>}
        <button className="btn sm:col-span-2" disabled={save.isPending}>{save.isPending ? "Guardando…" : editing ? "Guardar cambios (queda verificada hoy)" : "Publicar (queda verificada hoy)"}</button>
        {editing && <button type="button" className="btn-ghost sm:col-span-2" onClick={reset}>Cancelar edición</button>}
      </form>

      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <input className="input mt-0 max-w-xs" aria-label="Buscar en el catálogo" placeholder="Buscar por título" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className="input mt-0 w-auto" aria-label="Filtrar por estado" value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="">Todas</option><option value="vigente">Vigentes</option><option value="cerrada">Cerradas</option>
          </select>
        </div>
        {list.data?.items.filter((o) => (!status || o.status === status) && o.title.toLowerCase().includes(search.toLowerCase())).map((o) => (
          <article key={o.id} className="card flex flex-wrap items-center gap-4">
            {o.imageUrl
              ? <img src={o.imageUrl} alt="" className="h-16 w-16 rounded-xl object-cover" />
              : <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-clay-soft text-clay"><Icon name="calendar" /></span>}
            <div className="min-w-0 flex-1">
              <Link to="/convocatorias/$id" params={{ id: o.id }} className="font-bold hover:underline">{o.title}</Link>
              <p className="text-sm text-stone-500"><span className="capitalize">{o.kind}</span> · {o.closesAt ? `Cierra ${formatDate(o.closesAt)}` : "Sin fecha de cierre"}{o.status === "cerrada" && " · Cerrada"}</p>
            </div>
            <div className="flex gap-2">
              {o.status === "vigente" && <button className="btn" disabled={announce.isPending} onClick={() => void askAnnounce(o)}>Avisar</button>}
              <button className="btn-ghost" onClick={() => { reset(); setEditing(o); setForm(toInput(o)); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Editar</button>
              <button className="btn-ghost" onClick={() => { reset(); setForm({ ...toInput(o), title: `${o.title} (copia)`.slice(0, 200), opensAt: null, closesAt: null }); window.scrollTo({ top: 0, behavior: "smooth" }); toast("Copia lista: cambia las fechas y publica."); }}>Duplicar</button>
              <button className="btn-ghost text-red-700" onClick={() => void askDelete(o)}>Eliminar</button>
            </div>
          </article>
        ))}
        {list.data?.items.length === 0 && <p className="text-stone-500">Todavía no publicaste convocatorias.</p>}
      </div>
    </section>
  );
}
