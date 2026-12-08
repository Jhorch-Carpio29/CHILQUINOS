import { useState } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CourseDetail, Material } from "@chaski/contracts";
import { api } from "../../api/client";
import { Icon, type IconName } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { useFeedback } from "../../shared/ui/feedback";
import { formatDate } from "../../shared/dates";
import { useSession } from "../auth/useSession";
import { fileSize } from "../mentors/labels";
import { Cover } from "./CourseCard";
import { COURSE_KIND, MATERIAL_KIND, MODALITY, priceLabel, youtubeEmbed } from "./labels";
import { Questions } from "../messages/Questions";

function MaterialRow({ m, canMark, onDone }: { m: Material; canMark: boolean; onDone: (done: boolean) => void }) {
  const [playing, setPlaying] = useState(false);
  const kind = MATERIAL_KIND[m.kind];
  const embed = m.url && !m.isFile ? youtubeEmbed(m.url) : null;
  const video = m.url && (embed || (m.isFile && m.kind === "video"));

  return (
    <li className="rounded-2xl border border-stone-200 p-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${m.url ? "bg-clay-soft text-clay" : "bg-stone-100 text-stone-400"}`}>
          <Icon name={m.url ? kind.icon : "lock"} />
        </span>
        <div className="min-w-0 grow basis-44">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {m.title}
            {m.free && <span className="chip">Muestra libre</span>}
          </p>
          <p className="text-xs text-stone-500">{[kind.label, m.size ? fileSize(m.size) : "", m.description].filter(Boolean).join(" · ")}</p>
        </div>
        {video ? (
          <button type="button" className="btn-ghost" aria-expanded={playing} onClick={() => setPlaying(!playing)}><Icon name="play" className="h-4 w-4" /> {playing ? "Cerrar" : "Ver clase"}</button>
        ) : m.url ? (
          <a className="btn-ghost" href={m.url} target="_blank" rel="noreferrer noopener">
            <Icon name={m.isFile ? "download" : "arrow"} className="h-4 w-4" /> Abrir
          </a>
        ) : null}
        {canMark && (
          <label className="flex cursor-pointer items-center gap-1.5 text-sm">
            <input type="checkbox" checked={m.done} onChange={(e) => onDone(e.target.checked)} /> Visto
          </label>
        )}
      </div>
      {playing && video && (
        <div className="mt-3 overflow-hidden rounded-xl bg-black">
          {embed ? (
            <iframe src={embed} title={m.title} className="aspect-video w-full" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
          ) : (
            <video src={m.url!} controls autoPlay playsInline className="aspect-video w-full" />
          )}
        </div>
      )}
    </li>
  );
}

/** Botón principal según quién mira y en qué estado está. */
function Action({ c }: { c: CourseDetail }) {
  const { user, onlyStaff } = useSession();
  const qc = useQueryClient();
  const { toast, confirm } = useFeedback();
  const refresh = () => {
    for (const key of ["course", "courses", "my-courses", "admin-courses"]) void qc.invalidateQueries({ queryKey: [key] });
  };
  const onError = (e: Error) => toast(e.message, "error");
  const enroll = useMutation({
    mutationFn: api.enroll,
    onSuccess: (d) => { toast(d.enrollment === "activa" ? "¡Listo! Ya puedes abrir todo." : "Anotado. Se activará cuando lo confirmemos."); refresh(); },
    onError,
  });
  const leave = useMutation({ mutationFn: api.leaveCourse, onSuccess: () => { toast("Saliste del curso."); refresh(); }, onError });

  if (onlyStaff) return <p className="rounded-xl bg-stone-100 p-3 text-sm">Vista de administración: así lo ven los estudiantes.</p>;
  if (c.kind === "servicio") return null;
  if (!user) return <Link to="/ingresar" search={{ modo: "crear" }} className="btn w-full py-3">Crear cuenta para inscribirme</Link>;
  if (!c.enrollment) {
    return <button type="button" className="btn w-full py-3" disabled={enroll.isPending} onClick={() => enroll.mutate(c.id)}>{c.price ? "Quiero inscribirme" : "Inscribirme gratis"}</button>;
  }
  return (
    <div className="space-y-2">
      <p className={`rounded-xl p-3 text-sm font-semibold ${c.enrollment === "activa" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`}>
        {c.enrollment === "activa" ? "Estás inscrito." : "Tu inscripción está pendiente. Escríbenos para coordinar."}
      </p>
      <button
        type="button"
        className="cursor-pointer text-sm text-stone-500 underline"
        onClick={async () => { if (await confirm({ title: "¿Salir de este curso?", text: "Podrás volver a inscribirte.", action: "Salir", danger: true })) leave.mutate(c.id); }}
      >
        Salir del curso
      </button>
    </div>
  );
}

export function CourseDetailPage() {
  const { id } = useParams({ from: "/cursos/$id" });
  const { user, hasRole } = useSession();
  const qc = useQueryClient();
  const { toast } = useFeedback();
  const query = useQuery({ queryKey: ["course", id, user?.id], queryFn: () => api.course(id) });
  const done = useMutation({
    mutationFn: api.setDone,
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["course", id] }); void qc.invalidateQueries({ queryKey: ["my-courses"] }); },
    onError: (e: Error) => toast(e.message, "error"),
  });
  const share = async (title: string) => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else { await navigator.clipboard.writeText(url); toast("Enlace copiado."); }
    } catch { /* la persona cerró el cuadro de compartir */ }
  };
  if (query.isLoading) return <Skeleton />;
  const c = query.data;
  if (!c) return <p className="text-red-700">No encontramos este curso.</p>;

  const sections = [...new Set(c.items.map((m) => m.section))];
  const seen = c.items.filter((m) => m.done).length;
  const percent = c.items.length ? Math.round((seen / c.items.length) * 100) : 0;
  const facts: [string, string, IconName][] = [
    ["Precio", priceLabel(c.price), "star"],
    ["Modalidad", MODALITY[c.modality], "globe"],
    ["Nivel", c.level, "chart"],
    ["Inicia", c.startsOn ? formatDate(c.startsOn) : "", "calendar"],
    ["Horario", c.schedule, "bell"],
    ["Quién enseña", c.instructor, "user"],
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/cursos" className="text-sm font-semibold text-clay underline">← Toda la oferta</Link>
        <div className="flex flex-wrap gap-2">
          {hasRole("admin") && c.kind !== "servicio" && <Link to="/admin" search={{ seccion: "cursos", curso: c.id }} className="btn"><Icon name="book" className="h-4 w-4" /> Agregar materiales</Link>}
          <button type="button" className="btn-ghost" onClick={() => void share(c.title)}><Icon name="share" className="h-4 w-4" /> Compartir</button>
        </div>
      </div>
      {!c.published && <p className="rounded-xl bg-amber-50 p-3 text-sm">Borrador: todavía no se ve en el sitio.</p>}

      <header className="card overflow-hidden p-0">
        <div className="relative">
          <Cover course={c} className="h-56 w-full sm:h-72" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-7">
            <p className="text-xs font-bold uppercase tracking-widest text-amber-300">{[COURSE_KIND[c.kind].one, c.category].filter(Boolean).join(" · ")}</p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-4xl">{c.title}</h1>
            {c.summary && <p className="mt-2 max-w-2xl text-sm text-white/85 sm:text-base">{c.summary}</p>}
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          {c.learnings.length > 0 && (
            <section className="card">
              <h2 className="text-lg font-bold">{c.kind === "servicio" ? "Qué incluye" : "Lo que aprenderás"}</h2>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {c.learnings.map((x) => <li key={x} className="flex gap-2 text-sm"><Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-clay" /> {x}</li>)}
              </ul>
            </section>
          )}
          {c.description && (
            <section className="card">
              <h2 className="text-lg font-bold">Descripción</h2>
              <p className="mt-2 whitespace-pre-line text-stone-700">{c.description}</p>
            </section>
          )}
          {c.items.length === 0 && c.kind !== "servicio" && (
            <section className="card text-center">
              <Icon name="book" className="mx-auto h-8 w-8 text-stone-400" />
              <h2 className="mt-2 font-bold">Materiales en camino</h2>
              <p className="text-sm text-stone-500">Aquí aparecerán las clases, diapositivas y libros del curso.</p>
              <Link to="/cursos" search={{ ver: "biblioteca" }} className="btn-ghost mt-3">Ver la biblioteca gratis</Link>
            </section>
          )}
          {c.items.length > 0 && (
            <section className="card space-y-4">
              <div>
                <h2 className="text-lg font-bold">Contenido</h2>
                {c.enrollment === "activa" && (
                  <div className="mt-2">
                    <p className="flex justify-between text-xs font-semibold"><span>{seen} de {c.items.length} vistos</span><span className="text-clay">{percent}%</span></p>
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-stone-200" role="progressbar" aria-label="Tu avance" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
                      <div className="accent-bg h-full rounded-full transition-all" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                )}
              </div>
              {sections.map((section) => (
                <div key={section}>
                  {section && <h3 className="mb-2 font-bold text-clay">{section}</h3>}
                  <ul className="space-y-2">
                    {c.items.filter((m) => m.section === section).map((m) => (
                      <MaterialRow key={m.id} m={m} canMark={c.enrollment === "activa"} onDone={(value) => done.mutate({ id: m.id, done: value })} />
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          )}
          <Questions target="curso" id={c.id} title="Preguntas sobre este curso" />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <section className="card space-y-3">
            <p className={`text-3xl font-extrabold ${c.price ? "" : "text-emerald-700"}`}>{priceLabel(c.price)}</p>
            <Action c={c} />
            {c.liveUrl && <a className="btn w-full py-3" href={c.liveUrl} target="_blank" rel="noreferrer noopener"><Icon name="play" className="h-5 w-5" /> Entrar a la clase en vivo</a>}
            {c.hasLive && !c.liveUrl && <p className="flex items-center gap-2 text-sm text-stone-600"><Icon name="lock" className="h-4 w-4" /> Tiene clases en vivo para inscritos.</p>}
            {c.whatsappUrl && (
              <a className="inline-flex w-full justify-center gap-2 rounded-xl bg-green-600 px-5 py-3 font-bold text-white hover:bg-green-700" href={c.whatsappUrl} target="_blank" rel="noreferrer">
                <Icon name="chat" /> Escribir por WhatsApp
              </a>
            )}
            {c.contactBlockedReason && !hasRole("admin") && (
              <p className="rounded-xl bg-stone-100 p-3 text-sm">
                {c.contactBlockedReason.replace("contactar mentores", "escribir por WhatsApp")}{" "}
                <Link to={user ? "/mi-ruta" : "/ingresar"} className="text-clay underline">{user ? "Ir a mi perfil" : "Ingresar"}</Link>
              </p>
            )}
          </section>
          <section className="card">
            <dl className="space-y-3 text-sm">
              {facts.filter(([, v]) => v).map(([k, v, icon]) => (
                <div key={k} className="flex gap-3">
                  <Icon name={icon} className="mt-0.5 h-5 w-5 text-clay" />
                  <div><dt className="text-stone-500">{k}</dt><dd className="font-semibold">{v}</dd></div>
                </div>
              ))}
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
