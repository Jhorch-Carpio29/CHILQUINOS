import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Opportunity, OpportunityInput } from "@chaski/contracts";
import { api } from "../../api/client";
import { STAFF_ROLES, useSession } from "../auth/useSession";
import { MentorsAdmin } from "./MentorsAdmin";
import { UsersAdmin } from "./UsersAdmin";
import { PageHeader } from "../../shared/ui/PageHeader";
import { Icon, type IconName } from "../../shared/ui/Icon";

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

type Tab = "catalogo" | "mentores" | "usuarios";

export function AdminPage() {
  const { user, loading, hasRole } = useSession();
  const [chosen, setTab] = useState<Tab | null>(null);
  if (loading) return <p>Cargando…</p>;
  if (!user || !hasRole(...STAFF_ROLES)) {
    return <div className="card mx-auto max-w-md text-center"><p>No tienes acceso al panel.</p><Link to="/ingresar" className="btn mt-3">Ingresar</Link></div>;
  }
  const tabs: { id: Tab; label: string; icon: IconName; allowed: boolean }[] = [
    { id: "catalogo", label: "Catálogo", icon: "book", allowed: hasRole("admin", "curador") },
    { id: "mentores", label: "Mentores y reportes", icon: "shield", allowed: hasRole("admin", "moderador") },
    { id: "usuarios", label: "Usuarios y roles", icon: "users", allowed: hasRole("admin") },
  ];
  const visible = tabs.filter((t) => t.allowed);
  const tab = chosen ?? visible[0]!.id;
  return (
    <div className="space-y-6">
      <PageHeader title="Gestión" subtitle="Solo ves las secciones que permite tu rol." />
      <div className="grid gap-6 lg:grid-cols-[15rem_1fr]">
        <aside className="card flex h-fit flex-wrap gap-1 p-2 lg:flex-col">
          {visible.map((t) => (
            <button key={t.id} className={`nav-link cursor-pointer ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
              <Icon name={t.icon} className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </aside>
        <div className="min-w-0">{tab === "catalogo" ? <OpportunitiesAdmin /> : tab === "mentores" ? <MentorsAdmin /> : <UsersAdmin />}</div>
      </div>
    </div>
  );
}
