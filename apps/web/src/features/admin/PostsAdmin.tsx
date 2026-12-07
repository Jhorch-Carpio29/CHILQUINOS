import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { POST_AUDIENCES, type PostAudience, type PostKind, type SitePost, type SitePostInput } from "@chaski/contracts";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { useFeedback } from "../../shared/ui/feedback";

const AUDIENCE: Record<PostAudience, string> = { todos: "Todo el público", estudiantes: "Solo estudiantes", mentores: "Solo mentores" };
const COPY: Record<PostKind, { one: string; title: string; body: string; empty: string }> = {
  aviso: { one: "comunicado", title: "Título", body: "Mensaje", empty: "Aún no hay comunicados." },
  faq: { one: "pregunta", title: "Pregunta", body: "Respuesta", empty: "Aún no hay preguntas." },
};

export function PostsAdmin({ kind }: { kind: PostKind }) {
  const qc = useQueryClient();
  const { toast, confirm } = useFeedback();
  const copy = COPY[kind];
  const blank: SitePostInput = { kind, title: "", body: "", audience: "todos", active: true };
  const posts = useQuery({ queryKey: ["admin-posts"], queryFn: api.adminPosts });
  const [form, setForm] = useState<SitePostInput>(blank);
  const [editing, setEditing] = useState<string | null>(null);

  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: ["admin-posts"] }), qc.invalidateQueries({ queryKey: ["site-posts"] })]);
  const onError = (e: Error) => toast(e.message, "error");
  const reset = () => { setForm(blank); setEditing(null); };
  const save = useMutation({ mutationFn: api.savePost, onSuccess: () => { toast(editing ? "Cambios guardados." : "Publicado."); reset(); void refresh(); }, onError });
  const toggle = useMutation({ mutationFn: api.savePost, onSuccess: () => void refresh(), onError });
  const remove = useMutation({ mutationFn: api.removePost, onSuccess: () => { toast("Eliminado."); void refresh(); }, onError });

  const input = ({ id: _id, createdAt: _at, ...rest }: SitePost): SitePostInput => rest;
  const edit = (p: SitePost) => { setEditing(p.id); setForm(input(p)); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const ask = async (p: SitePost) => {
    if (await confirm({ title: "¿Eliminar?", text: `"${p.title}" dejará de verse en el sitio.`, action: "Eliminar", danger: true })) {
      if (editing === p.id) reset();
      remove.mutate(p.id);
    }
  };
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate({ id: editing, body: form }); };
  const items = posts.data?.items.filter((p) => p.kind === kind) ?? [];

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[2fr_3fr]">
      <form className="card space-y-4" onSubmit={submit}>
        <h2 className="font-bold">{editing ? `Editar ${copy.one}` : `Publicar ${copy.one}`}</h2>
        <label className="label">{copy.title}
          <input className="input" required minLength={3} maxLength={140} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>
        <label className="label">{copy.body}
          <textarea className="input min-h-28" required minLength={3} maxLength={600} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
        </label>
        {kind === "aviso" && (
          <label className="label">¿Quién lo ve?
            <select className="input" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value as PostAudience })}>
              {POST_AUDIENCES.map((a) => <option key={a} value={a}>{AUDIENCE[a]}</option>)}
            </select>
          </label>
        )}
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" className="h-4 w-4 accent-(--color-clay)" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Visible en el sitio
        </label>
        <div className="flex gap-2">
          <button className="btn" disabled={save.isPending}>{save.isPending ? "Guardando…" : editing ? "Guardar cambios" : "Publicar"}</button>
          {editing && <button type="button" className="btn-ghost" onClick={reset}>Cancelar</button>}
        </div>
      </form>

      <div className="space-y-3">
        {posts.isLoading && <Skeleton count={3} className="h-24" />}
        {items.map((p) => (
          <article key={p.id} className="card">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className={`rounded-full px-2.5 py-0.5 ${p.active ? "bg-green-100 text-green-800" : "bg-stone-100 text-stone-600"}`}>{p.active ? "Visible" : "Oculto"}</span>
              {kind === "aviso" && <span className="rounded-full bg-clay-soft px-2.5 py-0.5 text-clay">{AUDIENCE[p.audience]}</span>}
            </div>
            <h3 className="mt-2 font-bold">{p.title}</h3>
            <p className="mt-1 whitespace-pre-line text-sm text-stone-600">{p.body}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn-ghost" onClick={() => edit(p)}><Icon name="pencil" className="h-4 w-4" /> Editar</button>
              <button className="btn-ghost" disabled={toggle.isPending} onClick={() => toggle.mutate({ id: p.id, body: { ...input(p), active: !p.active } })}>{p.active ? "Ocultar" : "Mostrar"}</button>
              <button className="btn-ghost text-red-700" onClick={() => void ask(p)}>Eliminar</button>
            </div>
          </article>
        ))}
        {posts.data && items.length === 0 && <p className="card text-sm text-stone-500">{copy.empty}</p>}
      </div>
    </div>
  );
}
