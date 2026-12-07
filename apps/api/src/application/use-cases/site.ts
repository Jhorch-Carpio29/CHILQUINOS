import type { PhotoPlace, SitePhoto } from "@chaski/contracts";
import { DomainError, notFound } from "../../domain/errors";
import { fileUrl, readImage } from "../../domain/image";
import type { AuditLog, FileStorage, Hasher, StoredFile } from "../ports";

/** Cuántas fotos admite cada lugar. */
export const MAX_SITE_PHOTOS: Record<PhotoPlace, number> = { portada: 8, ingreso: 4, logo: 4 };

export interface SitePhotoRecord {
  id: string;
  key: string;
  caption: string | null;
  place: PhotoPlace;
}

export interface SitePhotoRepository {
  list(): Promise<SitePhotoRecord[]>;
  add(photo: SitePhotoRecord): Promise<void>;
  remove(id: string): Promise<void>;
  setCaption(id: string, caption: string | null): Promise<void>;
  /** Las fotos quedan en el orden de la lista. */
  reorder(ids: string[]): Promise<void>;
}

/** Fotos del carrusel del inicio, de la pantalla de ingreso y del logo. Son públicas. */
export class SiteService {
  constructor(
    private readonly repo: SitePhotoRepository,
    private readonly files: FileStorage | null,
    private readonly hasher: Hasher,
    private readonly audit: AuditLog,
  ) {}

  async list(place: PhotoPlace = "portada"): Promise<{ items: SitePhoto[] }> {
    const records = (await this.repo.list()).filter((p) => p.place === place);
    return { items: records.map((p) => ({ id: p.id, caption: p.caption, url: fileUrl(p.key)! })) };
  }

  async add(actorId: string, bytes: Uint8Array, caption: string | null, place: PhotoPlace = "portada") {
    const files = this.storage();
    const type = readImage(bytes);
    const max = MAX_SITE_PHOTOS[place];
    if ((await this.repo.list()).filter((p) => p.place === place).length >= max) {
      throw new DomainError("TOO_MANY_PHOTOS", `Aquí caben hasta ${max} fotos. Quita una primero.`, 409);
    }
    const id = this.hasher.id();
    const key = `site/${id}/${this.hasher.id()}.${type.ext}`;
    await files.put(key, bytes, type.mime);
    await this.repo.add({ id, key, caption: caption?.trim().slice(0, 120) || null, place });
    await this.audit.record({ actorId, action: "create", entity: "photo", entityId: id });
    return this.list(place);
  }

  async setCaption(actorId: string, id: string, caption: string | null) {
    const photo = await this.find(id);
    if (!photo) throw notFound("Imagen no encontrada");
    await this.repo.setCaption(id, caption?.trim() || null);
    await this.audit.record({ actorId, action: "update", entity: "photo", entityId: id });
    return this.list(photo.place);
  }

  async reorder(ids: string[]) {
    await this.repo.reorder(ids);
    const first = ids[0] ? await this.find(ids[0]) : undefined;
    return this.list(first?.place);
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
