import { useState } from "react";
import { Link, useSearch } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { COURSE_KINDS, COURSE_MODALITIES, type AdminCourse, type CourseInput } from "@chaski/contracts";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";
import { Skeleton } from "../../shared/ui/Skeleton";
import { StatCard } from "../../shared/ui/StatCard";
import { useFeedback } from "../../shared/ui/feedback";
import { Cover } from "../courses/CourseCard";
import { COURSE_KIND, MODALITY, priceLabel } from "../courses/labels";
import { MaterialsManager } from "./MaterialsManager";
import { EnrolleesList } from "./EnrolleesList";

const EMPTY: CourseInput = {
  kind: "curso", title: "", summary: "", description: "", category: "", level: "", modality: "virtual", schedule: "",
  startsOn: null, price: "", instructor: "", whatsappNumber: "", learnings: [], published: false, featured: false, liveUrl: "",
};

const toInput = (c: AdminCourse): CourseInput => {
  const { id: _id, coverUrl: _cover, materials: _materials, active: _active, pending: _pending, ...input } = c;
  return input;
};

export function useRefreshCourses() {
  const qc = useQueryClient();
  return () => {
    for (const key of ["admin-courses", "courses", "course", "my-courses", "enrollees", "library", "activity"]) void qc.invalidateQueries({ queryKey: [key] });
  };
}

function CourseForm({ course, onSaved }: { course: AdminCourse | null; onSaved: (id: string) => void }) {
  const { toast } = useFeedback();
  const refresh = useRefreshCourses();
  const [form, setForm] = useState<CourseInput>(course ? toInput(course) : EMPTY);
  const [learnings, setLearnings] = useState((course?.learnings ?? []).join("\n"));
  const set = (patch: Partial<CourseInput>) => setForm((f) => ({ ...f, ...patch }));
  const onError = (e: Error) => toast(e.message, "error");
  const save = useMutation({
    mutationFn: api.saveCourse,
    onSuccess: ({ id }) => { toast(form.published ? "Guardado y publicado." : "Guardado como borrador."); refresh(); onSaved(id); },
    onError,
  });
  const cover = useMutation({ mutationFn: api.courseCover, onSuccess: () => { toast("Portada actualizada."); refresh(); }, onError });

  const text = (key: "title" | "summary" | "category" | "level" | "schedule" | "price" | "instructor", label: string, max: number, placeholder: string, wide = false) => (
    <label className={wide ? "label sm:col-span-2" : "label"}>{label}
      <input className="input" maxLength={max} required={key === "title"} minLength={key === "title" ? 3 : undefined} placeholder={placeholder} value={form[key]} onChange={(e) => set({ [key]: e.target.value })} />
    </label>
  );

  return (
    <form
      className="card grid gap-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({ id: course?.id ?? null, body: { ...form, learnings: learnings.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 12) } });
      }}
    >
      <label className="label">Qué es
        <select className="input" value={form.kind} onChange={(e) => set({ kind: e.target.value as CourseInput["kind"] })}>
          {COURSE_KINDS.map((k) => <option key={k} value={k}>{COURSE_KIND[k].one}</option>)}
        </select>
      </label>
      <label className="label">Modalidad
        <select className="input" value={form.modality} onChange={(e) => set({ modality: e.target.value as CourseInput["modality"] })}>
          {COURSE_MODALITIES.map((m) => <option key={m} value={m}>{MODALITY[m]}</option>)}
        </select>
      </label>
      {text("title", "Título", 120, "Razonamiento matemático para el examen", true)}
      {text("summary", "Resumen corto", 220, "Una frase que invite a entrar", true)}
      {text("category", "Área", 60, "Matemática, Computación…")}
      {text("level", "Nivel", 60, "Básico, 5.º de secundaria…")}
      {text("price", "Precio (vacío = gratis)", 40, "S/ 50 al mes")}
      {text("instructor", "Quién enseña o atiende", 100, "Tu nombre")}
      {text("schedule", "Horario", 160, "Sábados 3 a 5 p. m.")}
      <label className="label">Fecha de inicio (opcional)
        <input type="date" className="input" value={form.startsOn ?? ""} onChange={(e) => set({ startsOn: e.target.value || null })} />
      </label>
      <label className="label sm:col-span-2">WhatsApp para consultas (opcional)
        <input className="input" placeholder="+51999999999" pattern="\+\d{8,15}" value={form.whatsappNumber} onChange={(e) => set({ whatsappNumber: e.target.value.replace(/\s/g, "") })} />
        <span className="mt-1 block text-xs font-normal text-stone-500">Solo lo ve quien ingresó y es mayor de edad o tiene autorización de su tutor.</span>
      </label>
      <label className="label sm:col-span-2">Enlace de la clase en vivo (opcional)
        <input className="input" type="url" placeholder="https://meet.google.com/…" value={form.liveUrl} onChange={(e) => set({ liveUrl: e.target.value.trim() })} />
        <span className="mt-1 block text-xs font-normal text-stone-500">Meet o Zoom. Solo lo ven los inscritos activos.</span>
      </label>
      <label className="label sm:col-span-2">Lo que aprenderán o incluye (una línea por punto)
        <textarea className="input min-h-24" value={learnings} onChange={(e) => setLearnings(e.target.value)} />
      </label>
      <label className="label sm:col-span-2">Descripción
        <textarea className="input min-h-32" maxLength={6000} value={form.description} onChange={(e) => set({ description: e.target.value })} />
      </label>
      {course ? (
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
          <Cover course={course} className="h-20 w-32 rounded-xl" />
          <label className="btn-ghost">
            <Icon name="camera" className="h-4 w-4" /> {cover.isPending ? "Subiendo…" : "Cambiar portada"}
            <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={cover.isPending} onChange={(e) => { const file = e.target.files?.[0]; if (file) cover.mutate({ id: course.id, file }); e.target.value = ""; }} />
          </label>
        </div>
      ) : <p className="text-sm text-stone-500 sm:col-span-2">Después de guardar podrás poner la portada y subir clases, diapositivas y libros.</p>}
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={form.published} onChange={(e) => set({ published: e.target.checked })} /> Publicado (visible en el sitio)
      </label>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={form.featured} onChange={(e) => set({ featured: e.target.checked })} /> Destacar en el inicio
      </label>
      <button className="btn py-3 sm:col-span-2" disabled={save.isPending}>{save.isPending ? "Guardando…" : "Guardar"}</button>
    </form>
  );
}

type Section = "datos" | "materiales" | "inscritos";

function Editor({ course, section, setSection, onBack, onSaved }: { course: AdminCourse | null; section: Section; setSection: (s: Section) => void; onBack: () => void; onSaved: (id: string) => void }) {
  const { toast, confirm } = useFeedback();
  const refresh = useRefreshCourses();
  const remove = useMutation({ mutationFn: api.removeCourse, onSuccess: () => { toast("Eliminado."); refresh(); onBack(); }, onError: (e: Error) => toast(e.message, "error") });
  const sections: [Section, string][] = [
    ["datos", "1. Datos"],
    ...(course && course.kind !== "servicio" ? ([["materiales", `2. Materiales (${course.materials})`], ["inscritos", `3. Inscritos (${course.active + course.pending})`]] as [Section, string][]) : []),
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn-ghost" onClick={onBack}>← Volver</button>
        <h2 className="min-w-0 flex-1 truncate text-lg font-bold">{course?.title ?? "Nuevo curso, taller o servicio"}</h2>
        {course && <Link to="/cursos/$id" params={{ id: course.id }} className="btn-ghost"><Icon name="eye" className="h-4 w-4" /> Ver como público</Link>}
        {course && (
          <button type="button" className="btn-ghost text-red-700" onClick={async () => { if (await confirm({ title: `¿Eliminar "${course.title}"?`, text: "Se borran sus materiales e inscripciones. No se puede deshacer.", action: "Eliminar", danger: true })) remove.mutate(course.id); }}>
            Eliminar
          </button>
        )}
      </div>
      {sections.length > 1 && (
        <div role="group" aria-label="Partes" className="inline-flex flex-wrap gap-1 rounded-2xl bg-stone-100 p-1">
          {sections.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={section === value} onClick={() => setSection(value)} className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-bold ${section === value ? "bg-white text-clay shadow-sm" : "text-stone-600"}`}>{label}</button>
          ))}
        </div>
      )}
      {section === "datos" && (
        <CourseForm
          key={course?.id ?? "nuevo"}
          course={course}
          onSaved={(id) => {
            onSaved(id);
            // Recién creado: lo siguiente es subirle materiales.
            if (!course) setSection("materiales");
          }}
        />
      )}
      {section === "materiales" && course && <MaterialsManager courseId={course.id} />}
      {section === "inscritos" && course && <EnrolleesList course={course} />}
    </div>
  );
}

export function CoursesAdmin() {
  const data = useQuery({ queryKey: ["admin-courses"], queryFn: api.adminCourses, refetchInterval: 30_000, refetchOnWindowFocus: true });
  const { curso } = useSearch({ from: "/admin" });
  const [editing, setEditing] = useState<string | "nuevo" | null>(curso ?? null);
  const [section, setSection] = useState<Section>(curso ? "materiales" : "datos");
  const edit = (id: string, part: Section = "datos") => { setSection(part); setEditing(id); };
  if (data.isLoading) return <Skeleton />;
  if (data.isError) return <p className="text-red-700">{data.error.message}</p>;
  const all = data.data!.items;

  if (editing) {
    const course = all.find((c) => c.id === editing) ?? null;
    if (editing !== "nuevo" && !course) return <Skeleton />;
    const part = course?.kind === "servicio" ? "datos" : section;
    return <Editor course={course} section={part} setSection={setSection} onBack={() => setEditing(null)} onSaved={setEditing} />;
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard tone="verde" icon="cap" value={all.filter((c) => c.published).length} label="Publicados" />
        <StatCard tone="azul" icon="book" value={all.reduce((n, c) => n + c.materials, 0)} label="Materiales" />
        <StatCard tone="rosa" icon="users" value={all.reduce((n, c) => n + c.active, 0)} label="Inscritos" />
        <StatCard tone="naranja" icon="bell" value={all.reduce((n, c) => n + c.pending, 0)} label="Por activar" />
      </div>
      <button type="button" className="btn" onClick={() => edit("nuevo")}>+ Nuevo curso, taller o servicio</button>
      {all.length === 0 && <p className="rounded-xl bg-amber-50 p-4 text-sm">Aún no ofreces nada. Crea tu primer curso, taller o servicio.</p>}
      <ul className="space-y-3">
        {all.map((c) => (
          <li key={c.id} className="card flex flex-wrap items-center gap-4">
            <Cover course={c} className="h-16 w-24 shrink-0 rounded-xl" />
            <div className="min-w-0 grow basis-52">
              <p className="flex flex-wrap items-center gap-2 font-bold">
                {c.title}
                <span className={`rounded-full px-2.5 py-0.5 text-xs ${c.published ? "bg-emerald-100 text-emerald-900" : "bg-stone-200 text-stone-800"}`}>{c.published ? "Publicado" : "Borrador"}</span>
                {c.featured && <span className="inline-flex items-center gap-1 rounded-full bg-amber-300 px-2 py-0.5 text-xs text-amber-950"><Icon name="star" className="h-3 w-3" /> Destacado</span>}
                {c.pending > 0 && <span className="rounded-full bg-violet-600 px-2 py-0.5 text-xs text-white">{c.pending} por activar</span>}
              </p>
              <p className="text-sm text-stone-500">{[COURSE_KIND[c.kind].one, c.category, priceLabel(c.price), `${c.materials} materiales`, `${c.active} inscritos`].filter(Boolean).join(" · ")}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {c.kind !== "servicio" && <button type="button" className="btn" onClick={() => edit(c.id, "materiales")}><Icon name="book" className="h-4 w-4" /> Subir materiales</button>}
              <button type="button" className="btn-ghost" onClick={() => edit(c.id)}><Icon name="pencil" className="h-4 w-4" /> Editar</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
