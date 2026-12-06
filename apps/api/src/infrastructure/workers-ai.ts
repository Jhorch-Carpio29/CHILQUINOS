import type { AiPort } from "../application/use-cases/chat";

interface ModelOutput {
  response?: string;
  choices?: { message?: { content?: string | null } }[];
}

export class WorkersAi implements AiPort {
  constructor(
    private readonly ai: Ai,
    /** Si se indica, las llamadas pasan por AI Gateway (métricas y control de consumo). */
    private readonly gateway?: string,
    private readonly model: string = "@cf/google/gemma-4-26b-a4b-it",
  ) {}

  async complete(system: string, user: string) {
    const out = (await this.ai.run(this.model as keyof AiModels, {
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      max_tokens: 400,
      // Sin "razonamiento" interno: respuestas directas y menos consumo.
      chat_template_kwargs: { enable_thinking: false },
    } as never, this.gateway ? { gateway: { id: this.gateway } } : undefined)) as ModelOutput;
    const text = out.choices?.[0]?.message?.content ?? out.response;
    if (!text) throw new Error("Respuesta vacía de la IA");
    return text;
  }
}
