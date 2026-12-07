export const ADMIN_TABS = ["resumen", "catalogo", "instituciones", "portada", "mentores", "usuarios", "actividad"] as const;
export type AdminTab = (typeof ADMIN_TABS)[number];
