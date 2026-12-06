import type { Mailer } from "../application/ports";

/** Envío real con Resend (API REST, sin SDK para mantener el Worker liviano). */
export class ResendMailer implements Mailer {
  constructor(private readonly apiKey: string, private readonly from: string) {}

  sendOtp(to: string, code: string) {
    return this.send(
      to,
      `Tu código de Chaski: ${code}`,
      `<p>Tu código de acceso es:</p><p style="font-size:28px;font-weight:bold;letter-spacing:4px">${code}</p><p>Vence en 10 minutos. Si no lo pediste, ignora este correo.</p>`,
    );
  }

  async send(to: string, subject: string, html: string) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: this.from, to, subject, html }),
    });
    if (!res.ok) throw new Error(`Resend respondió ${res.status}`);
  }
}

/** Desarrollo local: imprime el código en la consola de wrangler. */
export class ConsoleMailer implements Mailer {
  async sendOtp(to: string, code: string) {
    console.log(`[DEV] Código para ${to}: ${code}`);
  }
  async send(to: string, subject: string, html: string) {
    console.log(`[DEV] Correo para ${to}: ${subject} ${html}`);
  }
}
