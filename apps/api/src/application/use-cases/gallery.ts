import type { GalleryItem, GalleryKind } from "@chaski/contracts";
import { DomainError, notFound } from "../../domain/errors";
import { fileUrl } from "../../domain/image";
import { readGalleryFile, youtubeId } from "../../domain/media";
import type { AuditLog, ByteRange, Clock, FileStorage, Hasher, StoredFile } from "../ports";

export const MAX_GALLERY = 40;

export interface GalleryRecord {
  id: string;
  kind: GalleryKind;
  key: string | null;
  videoId: string | null;
  caption: string | null;
  createdAt: string;
}

export interface GalleryRepository {
  list(): Promise<GalleryRecord[]>;
  add(item: GalleryRecord): Promise<void>;
  remove(id: string): Promise<void>;
  setCaption(id: string, caption: string | null): Promise<void>;
  reorder(ids: string[]): Promise<void>;
}

const present = (r: GalleryRecord): GalleryItem => ({
  id: r.id,
  kind: r.kind,
  caption: r.caption,
  url: r.kind === "youtube" ? `https://www.youtube-nocookie.com/embed/${r.videoId}` : fileUrl(r.key)!,
  poster: r.kind === "youtube" ? `https://i.ytimg.com/vi/${r.videoId}/hqdefault.jpg` : null,
});

/** Fotos y videos del distrito. Son públicos y no se mezclan con la portada. */
export class GalleryService {
  constructor(
    private readonly repo: GalleryRepository,
    private readonly files: FileStorage | null,
    private readonly clock: Clock,
    private readonly hasher: Hasher,
    private readonly audit: AuditLog,
  ) {}

  async list() {
    return { items: (await this.repo.list()).map(present) };
  }

  async addFile(actorId: string, bytes: Uint8Array, caption: string | null) {
    const files = this.storage();
    const type = readGalleryFile(bytes);
    await this.checkRoom();
    const id = this.hasher.id();
    const key = `gallery/${id}/${this.hasher.id()}.${type.ext}`;
    await files.put(key, bytes, type.mime);
    return this.add(actorId, { id, kind: type.kind, key, videoId: null, caption });
  }

  async addLink(actorId: string, url: string, caption: string | null) {
    const videoId = youtubeId(url);
    if (!videoId) throw new DomainError("NOT_YOUTUBE", "Pega el enlace de un video de YouTube", 400);
    await this.checkRoom();
    return this.add(actorId, { id: this.hasher.id(), kind: "youtube", key: null, videoId, caption });
  }

  async setCaption(actorId: string, id: string, caption: string | null) {
    await this.find(id);
    await this.repo.setCaption(id, caption?.trim().slice(0, 120) || null);
    await this.audit.record({ actorId, action: "update", entity: "gallery", entityId: id });
    return this.list();
  }

  async reorder(ids: string[]) {
    await this.repo.reorder(ids);
    return this.list();
  }

  async remove(actorId: string, id: string) {
    const item = (await this.repo.list()).find((i) => i.id === id);
    if (!item) return;
    await this.repo.remove(id);
    if (item.key) await this.files?.delete(item.key);
    await this.audit.record({ actorId, action: "delete", entity: "gallery", entityId: id });
  }

  async read(id: string, file: string, range?: ByteRange): Promise<StoredFile> {
    const key = `gallery/${id}/${file}`;
    const stored = (await this.repo.list()).some((i) => i.id === id && i.key === key) ? await this.storage().get(key, range) : null;
    if (!stored) throw notFound("Archivo no encontrado");
    return stored;
  }

  private async add(actorId: string, item: Omit<GalleryRecord, "createdAt">) {
    await this.repo.add({ ...item, caption: item.caption?.trim().slice(0, 120) || null, createdAt: this.clock.now().toISOString() });
    await this.audit.record({ actorId, action: "create", entity: "gallery", entityId: item.id });
    return this.list();
  }

  private async checkRoom() {
    if ((await this.repo.list()).length >= MAX_GALLERY) throw new DomainError("TOO_MANY_PHOTOS", `La galería admite ${MAX_GALLERY}. Quita algo primero.`, 409);
  }

  private async find(id: string) {
    const item = (await this.repo.list()).find((i) => i.id === id);
    if (!item) throw notFound("No encontrado");
    return item;
  }

  private storage(): FileStorage {
    if (!this.files) throw new DomainError("PHOTOS_OFF", "La subida de archivos todavía no está disponible", 409);
    return this.files;
  }
}
