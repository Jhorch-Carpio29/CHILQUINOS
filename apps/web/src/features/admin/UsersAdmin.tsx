import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ROLES, type AdminUser, type Role } from "@chaski/contracts";
import { api } from "../../api/client";
import { Avatar } from "../../shared/ui/Avatar";
import { ROLE_INFO } from "../../shared/roles";
import { formatDate } from "../../shared/dates";
import { useSession } from "../auth/useSession";
import { useFeedback } from "../../shared/ui/feedback";
import { downloadCsv } from "./csv";

const COMMUNITY: Role[] = ["joven", "mentor"];
const HELPERS: Role[] = ["curador", "moderador"];
const SHOWN = ROLES.filter((r) => r !== "tutor");

export function UsersAdmin() {
  const qc = useQueryClient();
  const { user: me } = useSession();
  const { toast, confirm } = useFeedback();
  const users = useQuery({ queryKey: ["admin-users"], queryFn: api.users });
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Role | "">("");
  const done = (text: string) => () => {
    toast(text);
    qc.invalidateQueries({ queryKey: ["admin-users"] });
    qc.invalidateQueries({ queryKey: ["stats"] });
  };
  const onError = (e: Error) => toast(e.message, "error");
  const save = useMutation({ mutationFn: ({ id, roles }: { id: string; roles: Role[] }) => api.setRoles(id, roles), onSuccess: done("Roles actualizados."), onError });
  const block = useMutation({ mutationFn: api.setBlocked, onSuccess: done("Cuenta actualizada."), onError });
  const items = (users.data?.items ?? []).filter(
    (u) => (!filter || u.roles.includes(filter)) && `${u.email} ${u.name ?? ""}`.toLowerCase().includes(q.toLowerCase()),
  );

  const toggle = async (id: string, email: string, roles: Role[], role: Role) => {
    const on = roles.includes(role);
    // Estudiante/mentor y ayudante del panel no se mezclan: al dar uno se quita el otro.
    const family = HELPERS.includes(role) ? HELPERS : COMMUNITY;
    const kept = roles.filter((r) => family.includes(r) && r !== role);
    const next: Role[] = on ? (kept.length ? kept : ["joven"]) : [...kept, role];
    const lost = roles.filter((r) => !next.includes(r) && r !== role).map((r) => ROLE_INFO[r].label);
    const ok = await confirm({
      title: `¿${on ? "Quitar" : "Dar"} el rol ${ROLE_INFO[role].label}?`,
      text: `${email} · ${ROLE_INFO[role].does}${!on && lost.length ? ` Dejará de ser: ${lost.join(", ")}.` : ""}`,
      action: on ? "Quitar rol" : "Dar rol",
      danger: on || HELPERS.includes(role),
    });
    if (ok) save.mutate({ id, roles: next });
  };

  const toggleBlock = async (u: AdminUser) => {
    const ok = await confirm({
      title: u.blocked ? "¿Reactivar la cuenta?" : "¿Suspender la cuenta?",
      text: u.blocked ? `${u.email} podrá volver a entrar.` : `${u.email} saldrá de todos sus dispositivos y no podrá entrar hasta que la reactives.`,
      action: u.blocked ? "Reactivar" : "Suspender",
      danger: !u.blocked,
    });
    if (ok) block.mutate({ id: u.id, blocked: !u.blocked });
  };

  const exportList = () =>
    downloadCsv("chaski-usuarios.csv", [
      ["Nombre", "Correo", "Roles", "Registro", "Estado"],
      ...items.map((u) => [u.name ?? "", u.email, u.roles.map((r) => ROLE_INFO[r].label).join(" / "), u.createdAt.slice(0, 10), u.blocked ? "Suspendida" : "Activa"]),
    ]);

  return (
    <div className="space-y-4">
      <details className="card">
        <summary className="cursor-pointer font-bold">¿Qué puede hacer cada rol?</summary>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          {SHOWN.map((r) => (
            <div key={r}>
              <dt><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_INFO[r].badge}`}>{ROLE_INFO[r].label}</span></dt>
              <dd className="mt-1 text-sm text-stone-600">{ROLE_INFO[r].does}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-stone-600">Cada cuenta cumple un papel: estudiantes y mentores no entran al panel. El administrador es solo el propietario.</p>
      </details>
      <div className="flex flex-wrap items-center gap-2">
        <input className="input mt-0 max-w-xs" aria-label="Buscar persona" placeholder="Buscar por nombre o correo" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input mt-0 w-auto" aria-label="Filtrar por rol" value={filter} onChange={(e) => setFilter(e.target.value as Role | "")}>
          <option value="">Todos los roles</option>
          {SHOWN.map((r) => <option key={r} value={r}>{ROLE_INFO[r].label}</option>)}
        </select>
        <span className="text-sm text-stone-500">{items.length} persona(s)</span>
        <button className="btn-ghost ml-auto" disabled={!items.length} onClick={exportList}>Descargar lista (Excel)</button>
      </div>
      {items.map((u) => (
        <section key={u.id} className={`card flex flex-wrap items-center gap-4 ${u.blocked ? "border-red-300" : ""}`}>
          <Avatar src={u.avatarUrl} name={u.name || u.email} />
          <div className="min-w-0 grow basis-44">
            <p className="truncate font-bold">
              {u.name || "Sin nombre todavía"}
              {u.id === me?.id && <span className="chip ml-2">Tú</span>}
              {u.blocked && <span className="ml-2 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">Suspendida</span>}
            </p>
            <p className="truncate text-sm text-stone-500">{u.email} · desde {formatDate(u.createdAt)}</p>
          </div>
          {u.id !== me?.id && (
            <button className={`btn-ghost ${u.blocked ? "" : "text-red-700"}`} disabled={block.isPending} onClick={() => void toggleBlock(u)}>
              {u.blocked ? "Reactivar" : "Suspender"}
            </button>
          )}
          {u.roles.includes("admin") ? (
            <p className="w-full text-sm"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${ROLE_INFO.admin.badge}`}>✓ {ROLE_INFO.admin.label}</span> <span className="text-stone-500">Cuenta del propietario.</span></p>
          ) : (
          <fieldset className="flex w-full flex-wrap gap-2">
            <legend className="sr-only">Roles de {u.email}</legend>
            {SHOWN.filter((r) => r !== "admin" && !(u.roles.includes("mentor") && HELPERS.includes(r))).map((r) => {
              const on = u.roles.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={on}
                  disabled={save.isPending}
                  onClick={() => void toggle(u.id, u.email, u.roles, r)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-semibold transition disabled:cursor-default ${on ? `${ROLE_INFO[r].badge} border-transparent` : "border-stone-300 text-stone-500 hover:bg-stone-100"}`}
                >
                  {on ? "✓ " : "+ "}{ROLE_INFO[r].label}
                </button>
              );
            })}
          </fieldset>
          )}
        </section>
      ))}
      {users.data && items.length === 0 && <p className="text-stone-500">Nadie coincide con la búsqueda.</p>}
    </div>
  );
}
