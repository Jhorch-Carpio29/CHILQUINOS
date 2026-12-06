import type { Mailer } from "../application/ports";

/** Envío real con Resend (API REST, sin SDK para mantener el Worker liviano). */
export class ResendMailer implements Mailer {
  constructor(private readonly apiKey: string, private readonly from: string) {}

  async sendOtp(to: string, code: string) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: this.from,
        to,
        subject: `Tu código de Chaski: ${code}`,
        html: `<p>Tu código de acceso es:</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</p><p>Vence en 10 minutos. Si no lo pediste, ignora este correo.</p>`,
      }),
    });
    if (!res.ok) throw new Error(`Resend respondió ${res.status}`);
  }
}

/** Desarrollo local: imprime el código en la consola de wrangler. */
export class ConsoleMailer implements Mailer {
  async sendOtp(to: string, code: string) {
    console.log(`[DEV] Código para ${to}: ${code}`);
  }
}
