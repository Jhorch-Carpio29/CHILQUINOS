import type { ByteRange, FileStorage } from "../application/ports";

export class R2Storage implements FileStorage {
  constructor(private readonly bucket: R2Bucket) {}

  async put(key: string, bytes: Uint8Array, contentType: string) {
    await this.bucket.put(key, bytes, { httpMetadata: { contentType } });
  }

  async get(key: string, range?: ByteRange) {
    // Un rango fuera del archivo hace fallar a R2: en ese caso se entrega entero.
    const object = await this.bucket.get(key, range ? { range } : undefined).catch(() => this.bucket.get(key));
    if (!object) return null;
    let part: { start: number; end: number } | undefined;
    if (range) {
      const size = object.size;
      const start = "suffix" in range ? Math.max(0, size - range.suffix) : range.offset;
      const end = "suffix" in range || range.length === undefined ? size - 1 : Math.min(size, range.offset + range.length) - 1;
      if (start < size && end >= start) part = { start, end };
    }
    return { body: object.body, contentType: object.httpMetadata?.contentType ?? "application/octet-stream", size: object.size, range: part };
  }

  async delete(key: string) {
    await this.bucket.delete(key);
  }
}
