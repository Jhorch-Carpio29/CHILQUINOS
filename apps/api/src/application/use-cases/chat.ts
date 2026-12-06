import type { ChatResponse } from "@chaski/contracts";
import type { Clock } from "../ports";
import type { CatalogRepository } from "./catalog";

export interface AiPort {
  /** Devuelve el texto generado o lanza si la IA no está disponible. */
  complete(system: string, user: string): Promise<string>;
}

const STOPWORDS = new Set(["de", "la", "el", "en", "y", "a", "que", "para", "con", "un", "una", "los", "las", "por", "del", "me", "mi", "es", "se", "al", "como", "quiero", "puedo", "hay"]);

export function keywords(text: string): string[] {
  return [
    ...new Set(
      text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .split(/[^a-z0-9ñ]+/)
        .filter((w) => w.length > 2 && !STOPWORDS.has(w))
        // Plural simple: "becas" → "beca", "carreras" → "carrera".
        .map((w) => (w.length > 4 && w.endsWith("s") ? w.slice(0, -1) : w)),
    ),
  ].slice(0, 5);
}

const SYSTEM = `Eres Chaski, asistente de orientación para jóvenes de Chilcas (La Mar, Ayacucho).
Responde en español sencillo y breve.
Usa SOLO la información de CONTEXTO. Si no alcanza, di: "No tengo ese dato, revisa la fuente oficial".
Nunca inventes fechas, costos ni requisitos. Menciona la fuente cuando des un dato.`;

export class ChatService {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly ai: AiPort,
    private readonly clock: Clock,
  ) {}

  async ask(message: string): Promise<ChatResponse> {
    const now = this.clock.now();
    const found = new Map<string, Awaited<ReturnType<CatalogRepository["search"]>>[number]>();
    for (const word of keywords(message)) {
      for (const row of await this.catalog.search({ q: word }, now)) found.set(row.id, row);
    }
    const rows = [...found.values()].slice(0, 5);
    const sources = rows.map((r) => ({ id: r.id, title: r.title, url: r.sourceUrl, verifiedAt: r.verifiedAt }));

    if (rows.length === 0) {
      return {
        answer: "No tengo ese dato en mi catálogo todavía. Revisa la fuente oficial o explora las convocatorias vigentes.",
        sources: [],
        degraded: false,
      };
    }

    const context = rows
      .map(
        (r) =>
          `- ${r.title} (${r.kind}). ${r.summary} Cierre: ${r.closesAt ?? "sin fecha"}. Costo mensual: ${r.costPenPerMonth ?? "no indicado"} soles. Fuente: ${r.sourceUrl} (verificado ${r.verifiedAt.slice(0, 10)})`,
      )
      .join("\n");

    try {
      const answer = await this.ai.complete(SYSTEM, `CONTEXTO:\n${context}\n\nPREGUNTA: ${message}`);
      return { answer: answer.trim(), sources, degraded: false };
    } catch {
      // Degradación elegante: sin IA, mostramos los resultados encontrados.
      return {
        answer: "El asistente está descansando por hoy. Estas son las convocatorias que encontré:\n" + rows.map((r) => `• ${r.title}`).join("\n"),
        sources,
        degraded: true,
      };
    }
  }
}
