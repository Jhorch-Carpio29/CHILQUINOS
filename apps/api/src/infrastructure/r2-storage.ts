import type { FileStorage } from "../application/use-cases/account";

export class R2Storage implements FileStorage {
  constructor(private readonly bucket: R2Bucket) {}

  async put(key: string, bytes: Uint8Array, contentType: string) {
    await this.bucket.put(key, bytes, { httpMetadata: { contentType } });
  }

  async get(key: string) {
    const object = await this.bucket.get(key);
    return object ? { body: object.body, contentType: object.httpMetadata?.contentType ?? "application/octet-stream" } : null;
  }

  async delete(key: string) {
    await this.bucket.delete(key);
  }
}
