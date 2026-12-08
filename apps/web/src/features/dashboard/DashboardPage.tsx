import type { ReactNode } from "react";
import { Link, Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Avatar } from "../../shared/ui/Avatar";
import { Icon, type IconName } from "../../shared/ui/Icon";
import { StatCard, type Tone } from "../../shared/ui/StatCard";
import { WelcomeBanner, bannerButton, bannerGhost } from "../../shared/ui/WelcomeBanner";
import { Skeleton } from "../../shared/ui/Skeleton";
import { AREA_INFO, useArea } from "../../shared/area";
import { Announcements } from "../site/Announcements";
import { SignInPrompt } from "../../shared/SignInPrompt";
import { useSession } from "../auth/useSession";
import { useAccount } from "../account/useAccount";
import { FollowedList, ProfileProgress } from "./StudentExtras";
import { CourseCard } from "../courses/CourseCard";

type Target = "/mensajes" | "/mi-ruta" | "/avisos" | "/convocatorias" | "/ser-mentor";

function Stat({ to, icon, value, label, tone = "azul" }: { to: Target; icon: IconName; value: ReactNode; label: string; tone?: Tone }) {
  return (
    <Link to={to} className="transition hover:-translate-y-1">
      <StatCard icon={icon} tone={tone} value={value} label={label} />
    </Link>
  );
}

function MyCourses() {
  const mine = useQuery({ queryKey: ["my-courses"], queryFn: api.myCourses });
  if (!mine.data?.items.length) return null;
  return (
    <Section title="Mis cursos">
      {mine.data.items.map((c) => <CourseCard key={c.id} course={c} progress={{ done: c.done, pending: c.enrollment === "pendiente" }} />)}
    </Section>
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
  const inbox = useQuery({ queryKey: ["inbox"], queryFn: api.inbox });
  return (
    <Section title="Como estudiante">
      <Stat to="/mi-ruta" icon="route" value={route.data?.items.length ?? "–"} label="Opciones en mi ruta" />
      <Stat tone="rosa" to="/avisos" icon="bell" value={notes.data?.items.filter((n) => !n.readAt).length ?? "–"} label="Avisos sin leer" />
      <Stat tone="naranja" to="/convocatorias" icon="calendar" value={follows.data?.ids.length ?? "–"} label="Convocatorias que sigo" />
      <Stat tone="verde" to="/mensajes" icon="chat" value={inbox.data?.unread ?? "–"} label="Mensajes sin leer" />
    </Section>
  );
}

const MENTOR_STATUS: Record<string, string> = { pendiente: "En revisión", aprobado: "Publicado", pausado: "Pausado", suspendido: "Suspendido" };

function MentorSection() {
  const mine = useQuery({ queryKey: ["my-mentor"], queryFn: api.myMentor });
  const status = mine.data?.mentor?.status;
  const inbox = useQuery({ queryKey: ["inbox"], queryFn: api.inbox, refetchInterval: 30_000 });
  if (mine.data && !mine.data.mentor) {
    return (
      <Link to="/ser-mentor" className="card-link border-emerald-400">
        <strong className="text-lg">Completa tu perfil de mentor →</strong>
        <p className="mt-1 text-sm text-stone-600">Es lo único que falta para que los estudiantes puedan encontrarte.</p>
      </Link>
    );
  }
  return (
    <Section title="Como mentor">
      <Stat tone="verde" to="/ser-mentor" icon="users" value={status ? MENTOR_STATUS[status] : "–"} label="Estado de mi perfil" />
      <Stat tone="azul" to="/ser-mentor" icon="eye" value={mine.data?.mentor?.views ?? "–"} label="Visitas a mi perfil" />
      <Stat tone="naranja" to="/ser-mentor" icon="chat" value={mine.data?.mentor?.contacts ?? "–"} label="Veces que me contactaron" />
      <Stat tone="rosa" to="/mensajes" icon="chat" value={inbox.data?.unread ?? "–"} label="Mensajes sin leer" />
      <Stat tone="naranja" to="/mensajes" icon="help" value={inbox.data?.questions ?? "–"} label="Preguntas por responder" />
    </Section>
  );
}

export function DashboardPage() {
  const { user, loading, hasRole, onlyStaff } = useSession();
  const { account, displayName } = useAccount();
  const area = useArea();
  if (loading) return <Skeleton />;
  if (!user) return <SignInPrompt text="Ingresa para ver tu espacio." />;
  if (onlyStaff) return <Navigate to="/admin" replace />;
  const mentor = area === "mentor";
  return (
    <div className="space-y-8">
      <WelcomeBanner
        eyebrow={AREA_INFO[area].label}
        title={`Hola, ${displayName}`}
        text={mentor ? "Gracias por orientar a los chicos de Chilcas. Mantén tu perfil al día." : "Aquí están tus fechas, tus avisos y lo que puedes hacer hoy."}
        aside={<Avatar src={account?.avatarUrl} name={displayName} size="lg" className="ring-4 ring-white/30" />}
      >
        <Link to={mentor ? "/ser-mentor" : "/mi-ruta"} className={bannerButton}>{mentor ? "Mi perfil de mentor" : "Ver mi ruta"} <Icon name="arrow" className="h-4 w-4" /></Link>
        <Link to="/perfil" className={bannerGhost}>Editar mi cuenta</Link>
        {hasRole("admin", "curador", "moderador") && <Link to="/admin" className={bannerGhost}>Administración</Link>}
      </WelcomeBanner>
      <Announcements />
      {hasRole("joven") && account && <ProfileProgress account={account} />}
      {hasRole("joven") && <StudentSection />}
      {hasRole("joven") && <MyCourses />}
      {hasRole("joven") && <FollowedList />}
      {hasRole("mentor") && <MentorSection />}
    </div>
  );
}
