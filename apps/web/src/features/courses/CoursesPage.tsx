import { useState } from "react";
import { Link, useSearch } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { COURSE_KINDS, type CourseKind } from "@chaski/contracts";
import { api } from "../../api/client";
import { Banner } from "../../shared/ui/Banner";
import { Reveal } from "../../shared/ui/Reveal";
import { Skeleton } from "../../shared/ui/Skeleton";
import { useSession } from "../auth/useSession";
import { CourseCard } from "./CourseCard";
import { COURSE_KIND } from "./labels";
import { Library } from "./Library";

const plain = (v: string) => v.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function CoursesPage() {
  const { user, hasRole } = useSession();
  const { ver } = useSearch({ from: "/cursos" });
  const list = useQuery({ queryKey: ["courses"], queryFn: api.courses });
  const mine = useQuery({ queryKey: ["my-courses"], queryFn: api.myCourses, enabled: !!user });
  const [kind, setKind] = useState<CourseKind | "">("");
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const all = list.data?.items ?? [];
  const categories = [...new Set(all.map((c) => c.category).filter(Boolean))].sort();
  const items = all.filter(
    (c) => (!kind || c.kind === kind) && (!category || c.category === category) && plain(`${c.title} ${c.summary} ${c.category} ${c.instructor}`).includes(plain(q)),
  );

  return (
    <div className="space-y-8">
      <Banner tone="indigo" title="Prepárate con Chaski" subtitle="Cursos, talleres, clases, diapositivas y libros para llegar mejor preparado, aunque tengas pocos recursos.">
        {hasRole("admin") && <Link to="/admin" search={{ seccion: "cursos" }} className="inline-flex rounded-2xl bg-[#fff] px-5 py-3 font-bold text-indigo-800 transition hover:scale-105">Administrar la oferta</Link>}
      </Banner>

      <nav aria-label="Secciones" className="flex gap-1 border-b border-stone-200">
        {([[undefined, "Cursos y servicios"], ["biblioteca", "Biblioteca gratis"]] as const).map(([value, label]) => (
          <Link key={label} to="/cursos" search={value ? { ver: value } : {}} aria-current={ver === value ? "page" : undefined} className={`-mb-px border-b-2 px-4 py-2.5 text-sm font-bold transition ${ver === value ? "border-clay text-clay" : "border-transparent text-stone-500 hover:text-ink"}`}>
            {label}
          </Link>
        ))}
      </nav>

      {ver === "biblioteca" ? <Library /> : (
        <>
      {!!mine.data?.items.length && (
        <section>
          <h2 className="mb-3 text-xl font-bold">Mis cursos</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {mine.data.items.map((c) => <CourseCard key={c.id} course={c} progress={{ done: c.done, pending: c.enrollment === "pendiente" }} />)}
          </div>
        </section>
      )}

      {list.isLoading && <Skeleton />}
      {all.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Tipo" className="flex flex-wrap gap-1 rounded-2xl bg-stone-100 p-1">
            {(["", ...COURSE_KINDS] as const).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-bold ${kind === k ? "bg-white text-clay shadow-sm" : "text-stone-600"}`}>
                {k ? COURSE_KIND[k].many : "Todo"}
              </button>
            ))}
          </div>
          {categories.length > 0 && (
            <select className="input mt-0 w-auto" aria-label="Área" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="">Todas las áreas</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          <input className="input mt-0 max-w-xs" aria-label="Buscar curso" placeholder="Buscar" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      )}
      {list.data && all.length === 0 && <p className="rounded-xl bg-amber-50 p-4">Pronto publicaremos los primeros cursos y talleres.</p>}
      {all.length > 0 && items.length === 0 && <p className="text-stone-500">No hay nada con esos filtros.</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((c, i) => <Reveal key={c.id} delay={(i % 3) * 90} className="grid"><CourseCard course={c} /></Reveal>)}
      </div>
        </>
      )}
    </div>
  );
}
