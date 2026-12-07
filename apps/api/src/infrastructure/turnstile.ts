import type { BotVerifier } from "../application/ports";
import { DomainError } from "../domain/errors";

const URL_VERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const rejected = () => new DomainError("BOT_CHECK", "No pudimos confirmar que eres una persona. Inténtalo otra vez.", 403);

/**
 * Cloudflare Turnstile. En producción falla cerrado: sin secreto no pasa nadie.
 * En desarrollo, sin secreto no se verifica (para poder probar sin internet).
 */
export class Turnstile implements BotVerifier {
  constructor(
    private readonly secret: string | undefined,
    private readonly hostnames: string[],
    private readonly production: boolean,
    private readonly send: typeof fetch = (input, init) => fetch(input, init),
  ) {}

  async verify(token: string | undefined, action: "login" | "codigo", ip: string | undefined) {
    if (!this.secret && !this.production) return;
    if (!this.secret || !token || token.length > 2048) throw rejected();

    let result: { success?: boolean; action?: string; hostname?: string };
    try {
      const body = new URLSearchParams({ secret: this.secret, response: token });
      if (ip) body.set("remoteip", ip);
      const res = await this.send(URL_VERIFY, { method: "POST", body, signal: AbortSignal.timeout(10_000) });
      if (!res.ok) throw new Error(`siteverify ${res.status}`);
      result = await res.json();
    } catch (error) {
      console.error(error);
      throw rejected();
    }
    // Las claves de prueba no devuelven la acción ni el dominio reales: solo se exigen en producción.
    const wrongPlace = this.production && (result.action !== action || !this.hostnames.includes(result.hostname ?? ""));
    if (!result.success || wrongPlace) throw rejected();
  }
}
