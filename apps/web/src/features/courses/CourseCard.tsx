import { Link } from "@tanstack/react-router";
import type { Course } from "@chaski/contracts";
import { Icon } from "../../shared/ui/Icon";
import { COURSE_KIND, MODALITY, priceLabel } from "./labels";

export function Cover({ course, className }: { course: Pick<Course, "kind" | "coverUrl">; className: string }) {
  const kind = COURSE_KIND[course.kind];
  if (course.coverUrl) return <img src={course.coverUrl} alt="" loading="lazy" className={`object-cover ${className}`} />;
  return (
    <div className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${kind.color} ${className}`}>
      <span className="bubble -right-8 -top-8 h-28 w-28 bg-white/20" />
      <Icon name={kind.icon} className="h-14 w-14 text-white" />
    </div>
  );
}

export function CourseCard({ course, progress }: { course: Course; progress?: { done: number; pending: boolean } }) {
  const percent = progress && course.materials ? Math.round((progress.done / course.materials) * 100) : 0;
  return (
    <Link to="/cursos/$id" params={{ id: course.id }} className="card-link group flex h-full flex-col overflow-hidden p-0 text-left">
      <div className="relative">
        <Cover course={course} className="h-40 w-full transition duration-500 group-hover:scale-105" />
        <span className="absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white backdrop-blur">{COURSE_KIND[course.kind].one}</span>
        <span className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-xs font-bold ${course.price ? "bg-[#fff] text-[#1f2544]" : "bg-emerald-600 text-white"}`}>{priceLabel(course.price)}</span>
      </div>
      <div className="relative flex flex-1 flex-col p-5">
        {course.category && <p className="text-xs font-bold uppercase tracking-widest text-clay">{course.category}</p>}
        <h3 className="mt-1 line-clamp-2 text-lg font-bold">{course.title}</h3>
        {course.summary && <p className="mt-1 line-clamp-2 text-sm text-stone-600">{course.summary}</p>}
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-stone-500">
          <span className="inline-flex items-center gap-1"><Icon name="globe" className="h-3.5 w-3.5" /> {MODALITY[course.modality]}</span>
          {course.materials > 0 && <span className="inline-flex items-center gap-1"><Icon name="book" className="h-3.5 w-3.5" /> {course.materials} {course.materials === 1 ? "material" : "materiales"}</span>}
        </p>
        {progress ? (
          <div className="mt-auto pt-4">
            {progress.pending ? <p className="text-sm font-semibold text-amber-700">Esperando activación</p> : (
              <>
                <p className="flex justify-between text-xs font-semibold"><span>Tu avance</span><span className="text-clay">{percent}%</span></p>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-stone-200"><div className="accent-bg h-full rounded-full" style={{ width: `${percent}%` }} /></div>
              </>
            )}
          </div>
        ) : (
          <span className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-clay">Ver más <Icon name="arrow" className="h-4 w-4" /></span>
        )}
      </div>
    </Link>
  );
}
