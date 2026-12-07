import type { CourseInput, CourseKind, MaterialKind } from "@chaski/contracts";
import type { IconName } from "../../shared/ui/Icon";

export const COURSE_KIND: Record<CourseKind, { one: string; many: string; icon: IconName; color: string }> = {
  curso: { one: "Curso", many: "Cursos", icon: "cap", color: "from-indigo-600 to-sky-500" },
  taller: { one: "Taller", many: "Talleres", icon: "users", color: "from-emerald-700 to-teal-500" },
  servicio: { one: "Servicio", many: "Servicios", icon: "star", color: "from-fuchsia-700 to-orange-500" },
};
export const MATERIAL_KIND: Record<MaterialKind, { label: string; icon: IconName }> = {
  video: { label: "Clase en video", icon: "play" },
  presentacion: { label: "Diapositivas", icon: "chart" },
  libro: { label: "Libro", icon: "book" },
  documento: { label: "Documento", icon: "pencil" },
  enlace: { label: "Enlace", icon: "globe" },
};
export const MODALITY: Record<CourseInput["modality"], string> = { virtual: "Virtual", presencial: "Presencial", mixto: "Virtual y presencial" };
export const priceLabel = (price: string) => price || "Gratis";

/** Dirección para incrustar un video de YouTube, o null si el enlace es otra cosa. */
export function youtubeEmbed(link: string): string | null {
  const id = /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/.exec(link)?.[1];
  return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
}
