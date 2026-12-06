import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Avatar } from "../../shared/ui/Avatar";
import { Icon, type IconName } from "../../shared/ui/Icon";
import { RoleBadges } from "../../shared/ui/RoleBadge";
import { ROLE_INFO, mainRole } from "../../shared/roles";
import { SignInPrompt } from "../../shared/SignInPrompt";
import { closingLabel } from "../../shared/dates";
import { useSession } from "../auth/useSession";
import { useAccount } from "../account/useAccount";

type Target = "/mi-ruta" | "/avisos" | "/convocatorias" | "/ser-mentor" | "/admin";

function Stat({ to, icon, value, label }: { to: Target; icon: IconName; value: ReactNode; label: string }) {
  return (
    <Link to={to} className="card-link flex items-center gap-4">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-clay-soft text-clay"><Icon name={icon} className="h-6 w-6" /></span>
      <span>
        <span className="block text-2xl font-extrabold leading-tight">{value}</span>
        <span className="text-sm text-stone-600">{label}</span>
      </span>
    </Link>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </section>
  );
}

function StudentSection() {
  const follows = useQuery({ queryKey: ["follows"], queryFn: api.follows });
  const notes = useQuery({ queryKey: ["notifications"], queryFn: api.notifications });
  const route = useQuery({ queryKey: ["route"], queryFn: api.route });
  return (
    <Section title="Como estudiante">
      <Stat to="/mi-ruta" icon="route" value={route.data?.items.length ?? "–"} label="Opciones en mi ruta" />
      <Stat to="/avisos" icon="bell" value={notes.data?.items.filter((n) => !n.readAt).length ?? "–"} label="Avisos sin leer" />
      <Stat to="/convocatorias" icon="calendar" value={follows.data?.ids.length ?? "–"} label="Convocatorias que sigo" />
    </Section>
  );
}

const MENTOR_STATUS: Record<string, string> = { pendiente: "En revisión", aprobado: "Publicado", pausado: "Pausado", suspendido: "Suspendido" };

function MentorSection() {
  const mine = useQuery({ queryKey: ["my-mentor"], queryFn: api.myMentor });
  const status = mine.data?.mentor?.status;
  return (
    <Section title="Como mentor">
      <Stat to="/ser-mentor" icon="users" value={status ? MENTOR_STATUS[status] : "–"} label="Estado de mi perfil" />
    </Section>
  );
}

function CatalogSection() {
  const list = useQuery({ queryKey: ["opportunities", "admin"], queryFn: () => api.opportunities({ includeClosed: true }) });
  const open = list.data?.items.filter((o) => o.status === "vigente");
  return (
    <Section title="Gestión del catálogo">
      <Stat to="/admin" icon="book" value={open?.length ?? "–"} label="Convocatorias vigentes" />
      <Stat to="/admin" icon="calendar" value={open?.filter((o) => o.closesAt && closingLabel(o.closesAt).urgent).length ?? "–"} label="Cierran pronto" />
    </Section>
  );
}

function ModerationSection() {
  const data = useQuery({ queryKey: ["admin-mentors"], queryFn: api.adminMentors });
  return (
    <Section title="Moderación">
      <Stat to="/admin" icon="shield" value={data.data?.items.filter((m) => m.status === "pendiente").length ?? "–"} label="Mentores por revisar" />
      <Stat to="/admin" icon="flag" value={data.data?.reports.length ?? "–"} label="Reportes abiertos" />
    </Section>
  );
}

function UsersSection() {
  const users = useQuery({ queryKey: ["admin-users"], queryFn: api.users });
  return (
    <Section title="Comunidad">
      <Stat to="/admin" icon="users" value={users.data?.items.length ?? "–"} label="Personas registradas" />
    </Section>
  );
}

export function DashboardPage() {
  const { user, loading, hasRole } = useSession();
  const { account, displayName } = useAccount();
  if (loading) return <p>Cargando…</p>;
  if (!user) return <SignInPrompt text="Ingresa para ver tu espacio." />;
  const role = ROLE_INFO[mainRole(user.roles)];
  const incomplete = account && (!account.name || (account.photosEnabled && !account.avatarUrl));
  return (
    <div className="space-y-8">
      <section className={`flex flex-col items-center gap-4 rounded-3xl text-center sm:flex-row sm:text-left bg-gradient-to-br ${role.band} p-6 text-white sm:p-8`}>
        <Avatar src={account?.avatarUrl} name={displayName} size="lg" className="ring-4 ring-white/30" />
        <div className="min-w-0 sm:flex-1">
          <p className="text-sm font-semibold uppercase tracking-widest text-white/70">Panel de {role.label}</p>
          <h1 className="mt-1 text-3xl font-extrabold">Hola, {displayName}</h1>
          <div className="mt-2 flex justify-center sm:justify-start"><RoleBadges roles={user.roles} /></div>
        </div>
        <Link to="/perfil" className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-ink hover:bg-amber-50">Editar perfil</Link>
      </section>
      {incomplete && (
        <Link to="/perfil" className="flex items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm font-semibold text-amber-900">
          Completa tu perfil con tu nombre{account.photosEnabled && " y una foto"}. <Icon name="arrow" />
        </Link>
      )}
      {hasRole("joven") && <StudentSection />}
      {hasRole("mentor") && <MentorSection />}
      {hasRole("admin", "curador") && <CatalogSection />}
      {hasRole("admin", "moderador") && <ModerationSection />}
      {hasRole("admin") && <UsersSection />}
    </div>
  );
}
