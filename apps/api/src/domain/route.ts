import type { Opportunity, Profile, RouteItem } from "@chaski/contracts";
import { daysUntil } from "./milestones";

const NEARBY = ["chilcas", "san miguel", "la mar", "ayacucho", "huamanga"];

const plain = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/**
 * Reglas deterministas: primero se descarta lo no viable y luego se ordena.
 * Cada punto sumado deja una razón visible para el joven (nada de cajas negras).
 */
export function buildRoute(profile: Profile, opportunities: Opportunity[], now: Date): RouteItem[] {
  const budget = profile.monthlyBudgetPen;
  const items: RouteItem[] = [];

  for (const o of opportunities) {
    if (o.status === "cerrada") continue;
    if (budget !== null && o.costPenPerMonth !== null && o.costPenPerMonth > budget) continue;
    if (profile.wantsToLeave === false && o.city && !NEARBY.includes(plain(o.city))) continue;

    let score = 0;
    const reasons: string[] = [];
    const text = plain(`${o.title} ${o.summary} ${o.requirements ?? ""}`);
    const matched = profile.interests.filter((i) => text.includes(plain(i)));
    if (matched.length) {
      score += 3 * matched.length;
      reasons.push(`Coincide con tu interés: ${matched.join(", ")}`);
    }
    if (o.kind === "beca") {
      score += 2;
      reasons.push("Es una beca");
    }
    if (budget !== null && o.costPenPerMonth !== null) {
      score += 1;
      reasons.push(`Entra en tu presupuesto (S/ ${o.costPenPerMonth} al mes)`);
    }
    if (o.closesAt) {
      const days = daysUntil(o.closesAt, now);
      if (days <= 30) {
        score += 1;
        reasons.push(`Cierra pronto: faltan ${days} días`);
      }
    }
    if (o.costPenPerMonth === null) reasons.push("Costo no indicado: revisa la fuente oficial");
    items.push({ opportunity: o, score, reasons });
  }

  return items.sort((a, b) => b.score - a.score).slice(0, 10);
}
