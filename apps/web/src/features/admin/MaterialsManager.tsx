import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { MATERIAL_KINDS, type MaterialInput, type MaterialKind } from "@chaski/contracts";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { useFeedback } from "../../shared/ui/feedback";
import { MATERIAL_KIND } from "../courses/labels";
import { fileSize } from "../mentors/labels";
import { useRefreshCourses } from "./CoursesAdmin";

const EMPTY: MaterialInput = { section: "", title: "", kind: "video", description: "", free: true, url: "" };
const MAX_BYTES = 40 * 1024 * 1024;

const kindOf = (name: string): MaterialKind =>
  /\.(mp4|webm)$/i.test(name) ? "video" : /\.(pptx?)$/i.test(name) ? "presentacion" : /\.(pdf|epub)$/i.test(name) ? "libro" : "documento";

export function MaterialsManager({ courseId }: { courseId: string }) {
  const { toast, confirm } = useFeedback();
  const refresh = useRefreshCourses();
  const detail = useQuery({ queryKey: ["course", courseId, "admin"], queryFn: () => api.course(courseId) });
  const [form, setForm] = useState<MaterialInput>(EMPTY);
  const [mode, setMode] = useState<"archivo" | "enlace">("archivo");
  const [files, setFiles] = useState<File[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const set = (patch: Partial<MaterialInput>) => setForm((f) => ({ ...f, ...patch }));
  const onError = (e: Error) => toast(e.message, "error");

  const add = useMutation({
    mutationFn: async () => {
      if (mode === "enlace") return api.addMaterialLink({ courseId, body: form });
      // Varios a la vez: cada uno toma su nombre como título.
      for (const file of files) {
        const name = file.name.replace(/\.[^.]+$/, "").slice(0, 120);
        const title = files.length === 1 && form.title.trim() ? form.title : name.length > 1 ? name : "Material";
        await api.addMaterialFile({ courseId, file, body: { ...form, title, kind: files.length === 1 ? form.kind : kindOf(file.name) } });
      }
      return { ok: true as const };
    },
    onSuccess: () => {
      toast("Material agregado.");
      setForm((f) => ({ ...EMPTY, section: f.section, kind: f.kind, free: f.free }));
      setFiles([]);
      if (input.current) input.current.value = "";
    },
    onError,
    onSettled: refresh,
  });
  const remove = useMutation({ mutationFn: api.removeMaterial, onSuccess: () => { toast("Material quitado."); refresh(); }, onError });
  const visibility = useMutation({ mutationFn: api.updateMaterial, onSuccess: () => { toast("Visibilidad cambiada."); refresh(); }, onError });
  const reorder = useMutation({ mutationFn: api.orderMaterials, onSuccess: refresh, onError });

  if (detail.isLoading) return <Skeleton />;
  const items = detail.data?.items ?? [];
  const sections = [...new Set(items.map((m) => m.section).filter(Boolean))];

  const move = (from: number, step: number) => {
    const ids = items.map((m) => m.id);
    [ids[from], ids[from + step]] = [ids[from + step]!, ids[from]!];
    reorder.mutate({ courseId, ids });
  };
  const pick = (list: FileList | null) => {
    const chosen = [...(list ?? [])];
    const big = chosen.find((f) => f.size > MAX_BYTES);
    if (big) toast(`"${big.name}" pasa de 40 MB. Súbelo a YouTube o Drive y pega el enlace.`, "error");
    const ok = chosen.filter((f) => f.size <= MAX_BYTES);
    setFiles(ok);
    if (ok.length === 1) set({ kind: kindOf(ok[0]!.name) });
  };

  return (
    <div className="space-y-4">
      <form className="card grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (mode === "archivo" && !files.length) return toast("Elige un archivo.", "error"); add.mutate(); }}>
        <div role="group" aria-label="Cómo agregar" className="inline-flex w-fit gap-1 rounded-2xl bg-stone-100 p-1 sm:col-span-2">
          {([["archivo", "Subir archivo"], ["enlace", "Pegar enlace"]] as const).map(([value, label]) => (
            <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)} className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-bold ${mode === value ? "bg-white text-clay shadow-sm" : "text-stone-600"}`}>{label}</button>
          ))}
        </div>
        {mode === "archivo" ? (
          <label className="label sm:col-span-2">Archivos (PDF, PowerPoint, Word, Excel, EPUB, ZIP, imagen o video · 40 MB)
            <input ref={input} type="file" multiple className="input" accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.epub,.zip,.mp4,.webm,.jpg,.jpeg,.png,.webp" onChange={(e) => pick(e.target.files)} />
          </label>
        ) : (
          <label className="label sm:col-span-2">Enlace (YouTube, Drive, página)
            <input className="input" type="url" required placeholder="https://youtu.be/…" value={form.url} onChange={(e) => set({ url: e.target.value })} />
          </label>
        )}
        <label className="label">Tipo
          <select className="input" value={form.kind} onChange={(e) => set({ kind: e.target.value as MaterialKind })}>
            {MATERIAL_KINDS.map((k) => <option key={k} value={k}>{MATERIAL_KIND[k].label}</option>)}
          </select>
        </label>
        <label className="label">Unidad o módulo (opcional)
          <input className="input" maxLength={80} list="secciones" placeholder="Semana 1" value={form.section} onChange={(e) => set({ section: e.target.value })} />
          <datalist id="secciones">{sections.map((s) => <option key={s} value={s} />)}</datalist>
        </label>
        <label className="label">Título
          <input className="input" required={mode === "enlace" || files.length === 1} maxLength={120} disabled={mode === "archivo" && files.length > 1} placeholder={files.length > 1 ? "Se usa el nombre de cada archivo" : "Clase 1: fracciones"} value={form.title} onChange={(e) => set({ title: e.target.value })} />
        </label>
        <label className="label">Nota (opcional)
          <input className="input" maxLength={500} value={form.description} onChange={(e) => set({ description: e.target.value })} />
        </label>
        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-semibold text-stone-700">¿Quién puede abrirlo?</legend>
          <div className="mt-1 grid gap-2 sm:grid-cols-2">
            {([[true, "globe", "Todo el público", "Sin cuenta. Sale también en la biblioteca."], [false, "lock", "Solo inscritos", "Hay que inscribirse en el curso."]] as const).map(([value, icon, title, text]) => (
              <label key={title} className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3 ${form.free === value ? "border-clay bg-clay-soft" : "border-stone-200"}`}>
                <input type="radio" name="visibilidad" className="sr-only" checked={form.free === value} onChange={() => set({ free: value })} />
                <Icon name={icon} className="mt-0.5 h-5 w-5 shrink-0 text-clay" />
                <span><span className="block text-sm font-bold">{title}</span><span className="text-xs text-stone-500">{text}</span></span>
              </label>
            ))}
          </div>
        </fieldset>
        <button className="btn sm:col-span-2" disabled={add.isPending}>{add.isPending ? "Subiendo…" : files.length > 1 ? `Agregar ${files.length} materiales` : "Agregar material"}</button>
        <p className="text-xs text-stone-500 sm:col-span-2">Sube solo material tuyo, de libre distribución o con permiso de su autor.</p>
      </form>

      {items.length === 0 && <p className="text-sm text-stone-500">Todavía no hay materiales.</p>}
      <ul className="space-y-2">
        {items.map((m, i) => (
          <li key={m.id} className="card flex flex-wrap items-center gap-3 p-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-clay-soft text-clay"><Icon name={MATERIAL_KIND[m.kind].icon} /></span>
            <div className="min-w-0 grow basis-44">
              <p className="truncate font-semibold">{m.title}</p>
              <p className="text-xs text-stone-500">{[m.section, MATERIAL_KIND[m.kind].label, m.size ? fileSize(m.size) : "enlace", m.isFile ? `${m.opens} ${m.opens === 1 ? "apertura" : "aperturas"}` : ""].filter(Boolean).join(" · ")}</p>
            </div>
            <button
              type="button"
              className="btn-ghost"
              title="Cambiar quién puede abrirlo"
              disabled={visibility.isPending}
              onClick={() => visibility.mutate({ id: m.id, body: { section: m.section, title: m.title, kind: m.kind, description: m.description, free: !m.free, url: m.isFile ? "" : (m.url ?? "") } })}
            >
              <Icon name={m.free ? "globe" : "lock"} className="h-4 w-4" /> {m.free ? "Público" : "Inscritos"}
            </button>
            <a className="btn-ghost" href={m.url ?? "#"} target="_blank" rel="noreferrer noopener">Abrir</a>
            <button type="button" className="btn-ghost px-3" aria-label="Mostrar antes" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
            <button type="button" className="btn-ghost px-3" aria-label="Mostrar después" disabled={i === items.length - 1} onClick={() => move(i, 1)}>↓</button>
            <button type="button" className="btn-ghost text-red-700" onClick={async () => { if (await confirm({ title: `¿Quitar "${m.title}"?`, text: "Se borra el material.", action: "Quitar", danger: true })) remove.mutate(m.id); }}>Quitar</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
