import { DomainError, notFound } from "../../domain/errors";
import { readImage } from "../../domain/image";
import type { AuditLog, FileStorage, Hasher, StoredFile } from "../ports";

export interface CoverRepository {
  /** undefined si la convocatoria no existe. */
  getImageKey(id: string): Promise<string | null | undefined>;
  setImageKey(id: string, key: string | null): Promise<void>;
}

/** Afiches de las convocatorias: son públicos, pero solo los cambia quien gestiona el catálogo. */
export class CoverService {
  constructor(
    private readonly repo: CoverRepository,
    private readonly files: FileStorage | null,
    private readonly hasher: Hasher,
    private readonly audit: AuditLog,
  ) {}

  async set(actorId: string, id: string, bytes: Uint8Array) {
    const files = this.storage();
    const type = readImage(bytes);
    const previous = await this.current(id);
    const key = `covers/${id}/${this.hasher.id()}.${type.ext}`;
    await files.put(key, bytes, type.mime);
    await this.repo.setImageKey(id, key);
    if (previous) await files.delete(previous);
    await this.audit.record({ actorId, action: "image", entity: "opportunity", entityId: id });
  }

  async remove(id: string) {
    const previous = await this.repo.getImageKey(id);
    if (!previous) return;
    await this.repo.setImageKey(id, null);
    await this.files?.delete(previous);
  }

  async read(id: string, file: string): Promise<StoredFile> {
    const key = `covers/${id}/${file}`;
    const stored = (await this.repo.getImageKey(id)) === key ? await this.storage().get(key) : null;
    if (!stored) throw notFound("Imagen no encontrada");
    return stored;
  }

  private async current(id: string) {
    const key = await this.repo.getImageKey(id);
    if (key === undefined) throw notFound("Convocatoria no encontrada");
    return key;
  }

  private storage(): FileStorage {
    if (!this.files) throw new DomainError("PHOTOS_OFF", "Las imágenes todavía no están disponibles", 409);
    return this.files;
  }
}
