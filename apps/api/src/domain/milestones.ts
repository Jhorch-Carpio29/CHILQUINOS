export const MILESTONES = [30, 7, 1] as const;

const DAY_MS = 86_400_000;

/** Días enteros hasta el cierre (UTC). Negativo si ya cerró. */
export function daysUntil(closesAt: string, now: Date): number {
  const target = Date.parse(`${closesAt.slice(0, 10)}T00:00:00Z`);
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  return Math.round((target - today) / DAY_MS);
}

/** Hito que corresponde hoy, o null si hoy no toca avisar. */
export function milestoneFor(closesAt: string, now: Date): number | null {
  const d = daysUntil(closesAt, now);
  return (MILESTONES as readonly number[]).includes(d) ? d : null;
}

export function statusFor(closesAt: string | null, now: Date): "vigente" | "cerrada" {
  return closesAt !== null && daysUntil(closesAt, now) < 0 ? "cerrada" : "vigente";
}
