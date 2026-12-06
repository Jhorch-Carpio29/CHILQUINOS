import type { RateLimiter } from "../application/ports";

/** Limitador simple por ventana fija sobre KV (suficiente para este volumen). */
export class KvRateLimiter implements RateLimiter {
  constructor(private readonly kv: KVNamespace) {}
  async hit(key: string, limit: number, windowSeconds: number) {
    const bucket = Math.floor(Date.now() / (windowSeconds * 1000));
    const k = `rl:${key}:${bucket}`;
    const current = Number((await this.kv.get(k)) ?? 0);
    if (current >= limit) return false;
    await this.kv.put(k, String(current + 1), { expirationTtl: Math.max(60, windowSeconds) });
    return true;
  }
}
