import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Institution, InstitutionInput } from "@chaski/contracts";
import { api } from "../../api/client";
import { useFeedback } from "../../shared/ui/feedback";
import { INSTITUTION_TYPES } from "../institutions/types";

const EMPTY: InstitutionInput = { name: "", type: "universidad", city: "", website: null, description: null };

export function InstitutionsAdmin() {
  const qc = useQueryClient();
  const { toast, confirm } = useFeedback();
  const list = useQuery({ queryKey: ["institutions"], queryFn: api.institutions });
  const [form, setForm] = useState<InstitutionInput>(EMPTY);
  const [editing, setEditing] = useState<string | null>(null);

  const refresh = () => {
    for (const key of ["institutions", "opportunities", "opportunity"]) qc.invalidateQueries({ queryKey: [key] });
  };
  const reset = () => { setEditing(null); setForm(EMPTY); };
  const save = useMutation({
    mutationFn: () => (editing ? api.updateInstitution({ id: editing, body: form }) : api.createInstitution(form)),
    onSuccess: () => { toast("Institución guardada."); reset(); refresh(); },
    onError: (e: Error) => toast(e.message, "error"),
  });
  const del = useMutation({
    mutationFn: api.deleteInstitution,
    onSuccess: () => { toast("Institución eliminada."); refresh(); },
    onError: (e: Error) => toast(e.message, "error"),
  });

  const remove = async (i: Institution) => {
    const ok = await confirm({ title: `¿Eliminar ${i.name}?`, text: "Sus convocatorias se conservan, pero quedan sin institución.", action: "Eliminar", danger: true });
    if (!ok) return;
    if (editing === i.id) reset();
    del.mutate(i.id);
  };
  const set = (patch: Partial<InstitutionInput>) => setForm((f) => ({ ...f, ...patch }));

  return (
    <div className="space-y-6">
      <form className="card grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <h2 className="text-lg font-bold sm:col-span-2">{editing ? "Editar institución" : "Nueva institución"}</h2>
        <label className="label sm:col-span-2">Nombre
          <input className="input" required minLength={2} maxLength={160} value={form.name} onChange={(e) => set({ name: e.target.value })} />
        </label>
        <label className="label">Tipo
          <select className="input" value={form.type} onChange={(e) => set({ type: e.target.value as InstitutionInput["type"] })}>
            {Object.entries(INSTITUTION_TYPES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="label">Ciudad
          <input className="input" required maxLength={80} value={form.city} onChange={(e) => set({ city: e.target.value })} />
        </label>
        <label className="label sm:col-span-2">Página web oficial (opcional)
          <input className="input" type="url" placeholder="https://…" value={form.website ?? ""} onChange={(e) => set({ website: e.target.value || null })} />
        </label>
        <label className="label sm:col-span-2">Descripción (opcional)
          <textarea className="input min-h-20" maxLength={2000} value={form.description ?? ""} onChange={(e) => set({ description: e.target.value || null })} />
        </label>
        <button className="btn sm:col-span-2" disabled={save.isPending}>{editing ? "Guardar cambios" : "Agregar institución"}</button>
        {editing && <button type="button" className="btn-ghost sm:col-span-2" onClick={reset}>Cancelar edición</button>}
      </form>

      <div className="space-y-3">
        {list.data?.items.map((i) => (
          <article key={i.id} className="card flex flex-wrap items-center gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-bold">{i.name}</p>
              <p className="text-sm text-stone-500">{INSTITUTION_TYPES[i.type]} · {i.city}</p>
            </div>
            <button className="btn-ghost" onClick={() => { const { id, ...input } = i; setEditing(id); setForm(input); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Editar</button>
            <button className="btn-ghost text-red-700" onClick={() => void remove(i)}>Eliminar</button>
          </article>
        ))}
        {list.data?.items.length === 0 && <p className="text-stone-500">Todavía no agregaste instituciones.</p>}
      </div>
    </div>
  );
}
