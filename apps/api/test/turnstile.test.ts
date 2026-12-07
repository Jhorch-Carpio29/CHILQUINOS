import { describe, expect, it } from "vitest";
import { Turnstile } from "../src/infrastructure/turnstile";

const answer = (body: object) => (async () => new Response(JSON.stringify(body))) as unknown as typeof fetch;
const ok = { success: true, action: "login", hostname: "chaski.example" };

describe("verificación antirrobots", () => {
  const guard = (result: object, secret: string | undefined = "s", production = true) =>
    new Turnstile(secret, ["chaski.example"], production, answer(result));

  it("deja pasar solo con éxito, acción y dominio correctos", async () => {
    await expect(guard(ok).verify("t", "login", undefined)).resolves.toBeUndefined();
    await expect(guard({ ...ok, success: false }).verify("t", "login", undefined)).rejects.toMatchObject({ status: 403 });
    await expect(guard(ok).verify("t", "codigo", undefined)).rejects.toMatchObject({ status: 403 });
    await expect(guard({ ...ok, hostname: "otro.sitio" }).verify("t", "login", undefined)).rejects.toMatchObject({ status: 403 });
    await expect(guard(ok).verify(undefined, "login", undefined)).rejects.toMatchObject({ status: 403 });
  });

  it("en producción sin secreto no pasa nadie; en desarrollo sí", async () => {
    await expect(new Turnstile(undefined, [], true).verify("t", "login", undefined)).rejects.toMatchObject({ status: 403 });
    await expect(new Turnstile(undefined, [], false).verify(undefined, "login", undefined)).resolves.toBeUndefined();
  });
});
