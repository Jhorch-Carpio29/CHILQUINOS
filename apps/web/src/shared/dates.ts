const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "set", "oct", "nov", "dic"];

/** "2026-12-14" → "14 dic 2026" sin desfases de zona horaria. */
export function formatDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${MONTHS[(m ?? 1) - 1]} ${y}`;
}

export function closingLabel(closesAt: string): { text: string; urgent: boolean } {
  const [y, m, d] = closesAt.split("-").map(Number);
  const today = new Date();
  const days = Math.round((Date.UTC(y!, m! - 1, d!) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 86_400_000);
  if (days < 0) return { text: `Cerró el ${formatDate(closesAt)}`, urgent: false };
  if (days === 0) return { text: "¡Cierra hoy!", urgent: true };
  if (days === 1) return { text: "Cierra mañana", urgent: true };
  return { text: days <= 30 ? `Cierra en ${days} días` : `Cierra el ${formatDate(closesAt)}`, urgent: days <= 10 };
}
