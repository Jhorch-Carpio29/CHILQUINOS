import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ROLES, type Opportunity, type OpportunityInput, type Role } from "@chaski/contracts";
import { api } from "../../api/client";
import { STAFF_ROLES, useSession } from "../auth/useSession";
import { MentorsAdmin } from "./MentorsAdmin";

const EMPTY: OpportunityInput = {
  kind: "beca", title: "", summary: "", requirements: null, institutionId: null, city: null,
  costPenPerMonth: null, opensAt: null, closesAt: null, sourceUrl: "",
};

const toInput = (o: Opportunity): OpportunityInput => ({
  kind: o.kind, title: o.title, summary: o.summary, requirements: o.requirements, institutionId: o.institutionId, city: o.city,
  costPenPerMonth: o.costPenPerMonth, opensAt: o.opensAt, closesAt: o.closesAt, sourceUrl: o.sourceUrl,
});

function OpportunitiesAdmin() {
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["opportunities", "admin"], queryFn: () => api.opportunities({ includeClosed: true }) });
  const [form, setForm] = useState<OpportunityInput>(EMPTY);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const reset = () => { setEditing(null); setForm(EMPTY); setError(""); };
  const save = useMutation({
    mutationFn: (body: OpportunityInput) => (editing ? api.updateOpportunity({ id: editing, body }) : api.createOpportunity(body)),
    onSuccess: () => { reset(); qc.invalidateQueries({ queryKey: ["opportunities"] }); },
    onError: (e: Error) => setError(e.message),
  });
  const del = useMutation({ mutationFn: api.deleteOpportunity, onSuccess: () => qc.invalidateQueries({ queryKey: ["opportunities"] }) });
  const announce = useMutation({
    mutationFn: api.announce,
    onSuccess: (r) => alert(`Avisos creados: ${r.notified}. Correos en cola: ${r.emails}.`),
    onError: (e: Error) => alert(e.message),
  });
  const set = <K extends keyof OpportunityInput>(k: K, v: OpportunityInput[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <section className="space-y-6">
      <form className="card grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(form); }}>
        <h2 className="text-lg font-bold sm:col-span-2">{editing ? "Editar convocatoria" : "Nueva convocatoria"}</h2>
        <select className="input" value={form.kind} onChange={(e) => set("kind", e.target.value as OpportunityInput["kind"])}>
          <option value="beca">Beca</option><option value="admision">Admisión</option><option value="curso">Curso</option><option value="programa">Programa</option>
        </select>
        <input className="input" required placeholder="Título" value={form.title} onChange={(e) => set("title", e.target.value)} />
        <textarea className="input sm:col-span-2" required placeholder="Resumen" value={form.summary} onChange={(e) => set("summary", e.target.value)} />
        <input className="input" placeholder="Ciudad" value={form.city ?? ""} onChange={(e) => set("city", e.target.value || null)} />
        <input className="input" type="number" min={0} placeholder="Costo mensual (S/)" value={form.costPenPerMonth ?? ""} onChange={(e) => set("costPenPerMonth", e.target.value === "" ? null : Number(e.target.value))} />
        <label className="text-sm">Abre<input className="input" type="date" value={form.opensAt ?? ""} onChange={(e) => set("opensAt", e.target.value || null)} /></label>
        <label className="text-sm">Cierra<input className="input" type="date" value={form.closesAt ?? ""} onChange={(e) => set("closesAt", e.target.value || null)} /></label>
        <input className="input sm:col-span-2" required type="url" placeholder="URL de la fuente oficial (https://…)" value={form.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} />
        {error && <p className="text-sm text-red-700 sm:col-span-2">{error}</p>}
        <button className="btn sm:col-span-2" disabled={save.isPending}>{editing ? "Guardar cambios" : "Guardar"} (queda verificada hoy)</button>
        {editing && <button type="button" className="btn-ghost sm:col-span-2" onClick={reset}>Cancelar edición</button>}
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="text-stone-500"><th className="py-2">Título</th><th>Tipo</th><th>Cierra</th><th /></tr></thead>
          <tbody>
            {list.data?.items.map((o) => (
              <tr key={o.id} className="border-t border-stone-100">
                <td className="py-2 font-medium"><Link to="/convocatorias/$id" params={{ id: o.id }} className="hover:underline">{o.title}</Link></td>
                <td className="capitalize">{o.kind}</td><td>{o.closesAt ?? "—"}</td>
                <td className="whitespace-nowrap text-right">{o.status === "vigente" && <button className="mr-3 text-clay hover:underline" disabled={announce.isPending} onClick={() => confirm("¿Avisar a todos los jóvenes registrados?") && announce.mutate(o.id)}>Avisar</button>}<button className="mr-3 text-clay hover:underline" onClick={() => { setEditing(o.id); setForm(toInput(o)); setError(""); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Editar</button><button className="text-red-700 hover:underline" onClick={() => confirm("¿Eliminar?") && del.mutate(o.id, { onSuccess: () => { if (editing === o.id) reset(); } })}>Eliminar</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function UsersAdmin() {
  const qc = useQueryClient();
  const users = useQuery({ queryKey: ["admin-users"], queryFn: api.users });
  const save = useMutation({
    mutationFn: ({ id, roles }: { id: string; roles: Role[] }) => api.setRoles(id, roles),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
  return (
    <div className="card overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-stone-500"><th className="py-2">Correo</th><th>Roles</th></tr></thead>
        <tbody>
          {users.data?.items.map((u) => (
            <tr key={u.id} className="border-t border-stone-100">
              <td className="py-2">{u.email}</td>
              <td className="flex flex-wrap gap-2 py-2">
                {ROLES.map((r) => (
                  <label key={r} className="flex items-center gap-1">
                    <input type="checkbox" checked={u.roles.includes(r)} onChange={(e) => save.mutate({ id: u.id, roles: e.target.checked ? [...u.roles, r] : u.roles.filter((x) => x !== r) })} />
                    {r}
                  </label>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AdminPage() {
  const { user, loading, hasRole } = useSession();
  const [tab, setTab] = useState<"catalogo" | "mentores" | "usuarios">("catalogo");
  if (loading) return <p>Cargando…</p>;
  if (!user || !hasRole(...STAFF_ROLES)) {
    return <div className="card mx-auto max-w-md text-center"><p>No tienes acceso al panel.</p><Link to="/ingresar" className="btn mt-3">Ingresar</Link></div>;
  }
  return (
    <div>
      <h1 className="text-3xl font-extrabold">Panel de gestión</h1>
      <div className="mt-4 flex gap-2">
        <button className={tab === "catalogo" ? "btn" : "btn-ghost"} onClick={() => setTab("catalogo")}>Catálogo</button>
        {hasRole("admin", "moderador") && <button className={tab === "mentores" ? "btn" : "btn-ghost"} onClick={() => setTab("mentores")}>Mentores</button>}
        {hasRole("admin") && <button className={tab === "usuarios" ? "btn" : "btn-ghost"} onClick={() => setTab("usuarios")}>Usuarios y roles</button>}
      </div>
      <div className="mt-6">{tab === "catalogo" ? <OpportunitiesAdmin /> : tab === "mentores" ? <MentorsAdmin /> : <UsersAdmin />}</div>
    </div>
  );
}
