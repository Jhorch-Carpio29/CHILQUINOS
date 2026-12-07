import type { SitePhoto } from "@chaski/contracts";
import { DomainError, notFound } from "../../domain/errors";
import { fileUrl, readImage } from "../../domain/image";
import type { AuditLog, FileStorage, Hasher, StoredFile } from "../ports";

export const MAX_SITE_PHOTOS = 8;

export interface SitePhotoRecord {
  id: string;
  key: string;
  caption: string | null;
}

export interface SitePhotoRepository {
  list(): Promise<SitePhotoRecord[]>;
  add(photo: SitePhotoRecord): Promise<void>;
  remove(id: string): Promise<void>;
  setCaption(id: string, caption: string | null): Promise<void>;
  /** Las fotos quedan en el orden de la lista. */
  reorder(ids: string[]): Promise<void>;
}

/** Fotos del distrito que se muestran en la página de inicio. Son públicas. */
export class SiteService {
  constructor(
    private readonly repo: SitePhotoRepository,
    private readonly files: FileStorage | null,
    private readonly hasher: Hasher,
    private readonly audit: AuditLog,
  ) {}

  async list(): Promise<{ items: SitePhoto[] }> {
    const records = await this.repo.list();
    return { items: records.map((p) => ({ id: p.id, caption: p.caption, url: fileUrl(p.key)! })) };
  }

  async add(actorId: string, bytes: Uint8Array, caption: string | null) {
    const files = this.storage();
    const type = readImage(bytes);
    if ((await this.repo.list()).length >= MAX_SITE_PHOTOS) {
      throw new DomainError("TOO_MANY_PHOTOS", `La portada admite hasta ${MAX_SITE_PHOTOS} fotos. Quita una primero.`, 409);
    }
    const id = this.hasher.id();
    const key = `site/${id}/${this.hasher.id()}.${type.ext}`;
    await files.put(key, bytes, type.mime);
    await this.repo.add({ id, key, caption: caption?.trim().slice(0, 120) || null });
    await this.audit.record({ actorId, action: "create", entity: "photo", entityId: id });
    return this.list();
  }

  async setCaption(actorId: string, id: string, caption: string | null) {
    if (!(await this.find(id))) throw notFound("Imagen no encontrada");
    await this.repo.setCaption(id, caption?.trim() || null);
    await this.audit.record({ actorId, action: "update", entity: "photo", entityId: id });
    return this.list();
  }

  async reorder(ids: string[]) {
    await this.repo.reorder(ids);
    return this.list();
  }

  async remove(actorId: string, id: string) {
    const photo = await this.find(id);
    if (!photo) return;
    await this.repo.remove(id);
    await this.files?.delete(photo.key);
    await this.audit.record({ actorId, action: "delete", entity: "photo", entityId: id });
  }

  async read(id: string, file: string): Promise<StoredFile> {
    const key = `site/${id}/${file}`;
    const stored = (await this.find(id))?.key === key ? await this.storage().get(key) : null;
    if (!stored) throw notFound("Imagen no encontrada");
    return stored;
  }

  private async find(id: string) {
    return (await this.repo.list()).find((p) => p.id === id);
  }

  private storage(): FileStorage {
    if (!this.files) throw new DomainError("PHOTOS_OFF", "Las imágenes todavía no están disponibles", 409);
    return this.files;
  }
}
