import type { Hasher } from "../application/ports";

const toHex = (buf: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(buf as ArrayBuffer)].map((b) => b.toString(16).padStart(2, "0")).join("");

export const webHasher: Hasher = {
  async sha256(value) {
    return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
  },
  randomToken(bytes = 32) {
    return toHex(crypto.getRandomValues(new Uint8Array(bytes)));
  },
  randomDigits(length) {
    const out: number[] = [];
    while (out.length < length) {
      const [n] = crypto.getRandomValues(new Uint32Array(1));
      // Descarta valores sesgados para uniformidad.
      if (n !== undefined && n < 4_294_967_290) out.push(n % 10);
    }
    return out.join("");
  },
  id() {
    return crypto.randomUUID();
  },
};
