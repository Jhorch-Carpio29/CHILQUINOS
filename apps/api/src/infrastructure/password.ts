import type { PasswordHasher } from "../application/ports";

/** Máximo que admite Workers para PBKDF2. */
const ITERATIONS = 100_000;

const toHex = (bytes: Uint8Array) => [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (hex: string) => new Uint8Array((hex.match(/../g) ?? []).map((h) => parseInt(h, 16)));

async function derive(password: string, salt: Uint8Array, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt as BufferSource, iterations }, key, 256);
  return toHex(new Uint8Array(bits));
}

/** Comparación en tiempo constante. */
function same(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export const pbkdf2Passwords: PasswordHasher = {
  async hash(password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${await derive(password, salt, ITERATIONS)}`;
  },
  async verify(password, stored) {
    const [, iterations, salt, hash] = stored?.split("$") ?? [];
    const actual = await derive(password, salt ? fromHex(salt) : new Uint8Array(16), Number(iterations) || ITERATIONS);
    return !!hash && same(actual, hash);
  },
};
