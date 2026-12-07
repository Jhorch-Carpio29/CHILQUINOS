import { useMutation, useQuery } from "@tanstack/react-query";
import type { AdminCourse } from "@chaski/contracts";
import { api } from "../../api/client";
import { Skeleton } from "../../shared/ui/Skeleton";
import { useFeedback } from "../../shared/ui/feedback";
import { useRefreshCourses } from "./CoursesAdmin";
import { downloadCsv } from "./csv";

export function EnrolleesList({ course }: { course: AdminCourse }) {
  const { toast, confirm } = useFeedback();
  const refresh = useRefreshCourses();
  const list = useQuery({ queryKey: ["enrollees", course.id], queryFn: () => api.enrollees(course.id), refetchInterval: 30_000 });
  const onError = (e: Error) => toast(e.message, "error");
  const activate = useMutation({ mutationFn: api.activateEnrollee, onSuccess: () => { toast("Inscripción activada. Se le avisó por correo."); refresh(); }, onError });
  const remove = useMutation({ mutationFn: api.removeEnrollee, onSuccess: () => { toast("Retirado del curso."); refresh(); }, onError });
  if (list.isLoading) return <Skeleton />;
  const items = list.data?.items ?? [];

  if (!items.length) return <p className="text-sm text-stone-500">Todavía no hay inscritos.</p>;
  return (
    <div className="space-y-3">
      <button
        type="button"
        className="btn-ghost"
        onClick={() => downloadCsv("inscritos.csv", [["Nombre", "Correo", "Estado", "Vistos"], ...items.map((e) => [e.name ?? "", e.email, e.status, String(e.done)])])}
      >
        Descargar lista
      </button>
      <ul className="space-y-2">
        {items.map((e) => (
          <li key={e.userId} className="card flex flex-wrap items-center gap-3 p-3">
            <div className="min-w-0 grow basis-44">
              <p className="truncate font-semibold">{e.name ?? "Sin nombre"}</p>
              <p className="truncate text-xs text-stone-500">{e.email} · {e.done} de {course.materials} vistos</p>
            </div>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${e.status === "activa" ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>{e.status === "activa" ? "Activa" : "Pendiente"}</span>
            {e.status === "pendiente" && <button type="button" className="btn" disabled={activate.isPending} onClick={() => activate.mutate({ courseId: course.id, userId: e.userId })}>Activar</button>}
            <button
              type="button"
              className="btn-ghost text-red-700"
              onClick={async () => { if (await confirm({ title: `¿Retirar a ${e.name ?? e.email}?`, text: "Ya no podrá abrir los materiales.", action: "Retirar", danger: true })) remove.mutate({ courseId: course.id, userId: e.userId }); }}
            >
              Retirar
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
