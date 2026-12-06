export const ADMIN_TABS = ["resumen", "catalogo", "instituciones", "mentores", "usuarios", "actividad"] as const;
export type AdminTab = (typeof ADMIN_TABS)[number];
