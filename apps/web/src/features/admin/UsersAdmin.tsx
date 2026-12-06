import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ROLES, type Role } from "@chaski/contracts";
import { api } from "../../api/client";
import { Avatar } from "../../shared/ui/Avatar";
import { ROLE_INFO } from "../../shared/roles";
import { useSession } from "../auth/useSession";
import { useFeedback } from "../../shared/ui/feedback";

export function UsersAdmin() {
  const qc = useQueryClient();
  const { user: me } = useSession();
  const { toast, confirm } = useFeedback();
  const users = useQuery({ queryKey: ["admin-users"], queryFn: api.users });
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Role | "">("");
  const save = useMutation({
    mutationFn: ({ id, roles }: { id: string; roles: Role[] }) => api.setRoles(id, roles),
    onSuccess: () => { toast("Roles actualizados."); qc.invalidateQueries({ queryKey: ["admin-users"] }); qc.invalidateQueries({ queryKey: ["stats"] }); },
    onError: (e: Error) => toast(e.message, "error"),
  });
  const items = (users.data?.items ?? []).filter(
    (u) => (!filter || u.roles.includes(filter)) && `${u.email} ${u.name ?? ""}`.toLowerCase().includes(q.toLowerCase()),
  );

  const toggle = async (id: string, email: string, roles: Role[], role: Role) => {
    const on = roles.includes(role);
    const ok = await confirm({
      title: `¿${on ? "Quitar" : "Dar"} el rol ${ROLE_INFO[role].label}?`,
      text: `${email} · ${ROLE_INFO[role].does}`,
      action: on ? "Quitar rol" : "Dar rol",
      danger: on || role === "admin",
    });
    if (ok) save.mutate({ id, roles: on ? roles.filter((r) => r !== role) : [...roles, role] });
  };

  return (
    <div className="space-y-4">
      <details className="card">
        <summary className="cursor-pointer font-bold">¿Qué puede hacer cada rol?</summary>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          {ROLES.map((r) => (
            <div key={r}>
              <dt><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_INFO[r].badge}`}>{ROLE_INFO[r].label}</span></dt>
              <dd className="mt-1 text-sm text-stone-600">{ROLE_INFO[r].does}</dd>
            </div>
          ))}
        </dl>
      </details>
      <div className="flex flex-wrap gap-2">
        <input className="input mt-0 max-w-xs" aria-label="Buscar persona" placeholder="Buscar por nombre o correo" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input mt-0 w-auto" aria-label="Filtrar por rol" value={filter} onChange={(e) => setFilter(e.target.value as Role | "")}>
          <option value="">Todos los roles</option>
          {ROLES.map((r) => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}
        </select>
      </div>
      {items.map((u) => (
        <section key={u.id} className="card flex flex-wrap items-center gap-4">
          <Avatar src={u.avatarUrl} name={u.name || u.email} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{u.name || "Sin nombre todavía"}{u.id === me?.id && <span className="chip ml-2">Tú</span>}</p>
            <p className="truncate text-sm text-stone-500">{u.email}</p>
          </div>
          <fieldset className="flex w-full flex-wrap gap-2">
            <legend className="sr-only">Roles de {u.email}</legend>
            {ROLES.map((r) => {
              const on = u.roles.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={on}
                  disabled={save.isPending || (r === "admin" && u.id === me?.id)}
                  onClick={() => void toggle(u.id, u.email, u.roles, r)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition disabled:cursor-default ${on ? `${ROLE_INFO[r].badge} border-transparent` : "border-stone-300 text-stone-500 hover:bg-stone-100"}`}
                >
                  {on ? "✓ " : "+ "}{ROLE_INFO[r].label}
                </button>
              );
            })}
          </fieldset>
        </section>
      ))}
      {users.data && items.length === 0 && <p className="text-stone-500">Nadie coincide con la búsqueda.</p>}
    </div>
  );
}
