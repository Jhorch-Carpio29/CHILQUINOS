import type { Role } from "@chaski/contracts";
import type { IconName } from "../../shared/ui/Icon";

export const ADMIN_TABS = ["resumen", "catalogo", "instituciones", "cursos", "portada", "galeria", "comunicados", "preguntas", "mentores", "mensajes", "usuarios", "actividad"] as const;
export type AdminTab = (typeof ADMIN_TABS)[number];

export interface TabInfo { label: string; subtitle: string; icon: IconName; roles: Role[]; group: "General" | "Contenido del sitio" | "Comunidad" }

export const TAB_INFO: Record<AdminTab, TabInfo> = {
  resumen: { group: "General", label: "Resumen", subtitle: "Cómo va Chaski hoy.", icon: "chart", roles: ["admin"] },
  catalogo: { group: "Contenido del sitio", label: "Convocatorias", subtitle: "Publica, edita y avisa a los estudiantes.", icon: "calendar", roles: ["admin", "curador"] },
  instituciones: { group: "Contenido del sitio", label: "Instituciones", subtitle: "Universidades, institutos y entidades.", icon: "building", roles: ["admin", "curador"] },
  cursos: { group: "Contenido del sitio", label: "Cursos y servicios", subtitle: "Clases, talleres, libros y lo que ofreces.", icon: "cap", roles: ["admin"] },
  galeria: { group: "Contenido del sitio", label: "Galería de Chilcas", subtitle: "Fotos y videos del distrito.", icon: "play", roles: ["admin"] },
  portada: { group: "Contenido del sitio", label: "Portada, ingreso y logo", subtitle: "Elige primero dónde quieres que se vea la imagen.", icon: "camera", roles: ["admin"] },
  comunicados: { group: "Contenido del sitio", label: "Comunicados", subtitle: "Mensajes que aparecen en el inicio y en cada área.", icon: "megaphone", roles: ["admin"] },
  preguntas: { group: "Contenido del sitio", label: "Preguntas frecuentes", subtitle: "Las respuestas que ve el público.", icon: "help", roles: ["admin"] },
  mentores: { group: "Comunidad", label: "Mentores", subtitle: "Aprueba perfiles y atiende reportes.", icon: "shield", roles: ["admin", "moderador"] },
  mensajes: { group: "Comunidad", label: "Preguntas y reportes", subtitle: "Responde dudas de cursos y revisa chats reportados.", icon: "chat", roles: ["admin", "moderador"] },
  usuarios: { group: "Comunidad", label: "Usuarios y roles", subtitle: "Quién puede hacer qué.", icon: "users", roles: ["admin"] },
  actividad: { group: "Comunidad", label: "Actividad", subtitle: "Quién hizo cada cambio importante.", icon: "flag", roles: ["admin"] },
};
