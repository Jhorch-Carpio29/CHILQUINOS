import type { DocumentKind, Experience, MentorDocument } from "@chaski/contracts";

export const EXPERIENCE_LABEL: Record<Experience["kind"], string> = {
  trabajo: "Trabajo", practicas: "Prácticas", voluntariado: "Voluntariado", proyecto: "Proyecto", liderazgo: "Liderazgo",
};
export const DOCUMENT_LABEL: Record<DocumentKind, string> = {
  cv: "Currículum (CV)", constancia: "Constancia de estudios o matrícula", titulo: "Título, grado o diploma", certificado: "Certificado o reconocimiento",
};
export const DOCUMENT_STATUS: Record<MentorDocument["status"], { label: string; tone: string }> = {
  pendiente: { label: "En revisión", tone: "bg-amber-100 text-amber-900" },
  verificado: { label: "Verificado", tone: "bg-emerald-100 text-emerald-900" },
  rechazado: { label: "Rechazado", tone: "bg-red-100 text-red-900" },
};
export const years = (from: number, to: number | null) => (to === from ? `${from}` : `${from} – ${to ?? "hoy"}`);
export const fileSize = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);
