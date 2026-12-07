import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { PageHeader } from "../../shared/ui/PageHeader";
import { RoleGate } from "../../shared/RoleGate";
import { useSession } from "../auth/useSession";

export function NotificationsPage() {
  return (
    <RoleGate role="joven" signIn="Ingresa para ver tus avisos." other="Los avisos de cierre son para cuentas de estudiante.">
      <Notifications />
    </RoleGate>
  );
}

function Notifications() {
  const { user } = useSession();
  const qc = useQueryClient();
  const list = useQuery({ queryKey: ["notifications"], queryFn: api.notifications, enabled: !!user });
  const read = useMutation({ mutationFn: api.markRead, onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }) });

  const prefs = useQuery({ queryKey: ["preferences"], queryFn: api.preferences, enabled: !!user });
  const savePrefs = useMutation({ mutationFn: api.savePreferences, onSuccess: () => qc.invalidateQueries({ queryKey: ["preferences"] }) });

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Mis avisos" subtitle="Te avisamos 30, 7 y 1 día antes de que cierre lo que sigues." />
      {prefs.data && (
        <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
          <input type="checkbox" checked={prefs.data.emailOptIn} onChange={(e) => savePrefs.mutate(e.target.checked)} />
          Recibir también por correo
        </label>
      )}
      {list.data?.items.length === 0 && (
        <p className="mt-6 rounded-xl bg-amber-50 p-4 text-stone-600">
          Aún no tienes avisos. <Link to="/convocatorias" className="text-clay underline">Sigue una convocatoria</Link>.
        </p>
      )}
      <ul className="mt-6 space-y-3">
        {list.data?.items.map((n) => (
          <li key={n.id} className={`card flex items-center justify-between gap-3 ${n.readAt ? "opacity-60" : ""}`}>
            <Link to="/convocatorias/$id" params={{ id: n.opportunityId }} className="font-semibold hover:underline" onClick={() => !n.readAt && read.mutate(n.id)}>
              {n.title}
            </Link>
            {!n.readAt && <button className="btn-ghost shrink-0" onClick={() => read.mutate(n.id)}>Leído</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
