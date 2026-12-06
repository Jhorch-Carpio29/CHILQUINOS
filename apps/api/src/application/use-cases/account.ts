import type { Account, AccountInput } from "@chaski/contracts";
import { MAX_AVATAR_BYTES, avatarUrl, canViewAvatar, detectImage } from "../../domain/avatar";
import { DomainError, notFound } from "../../domain/errors";
import type { Hasher, UserRecord } from "../ports";

export interface AccountRecord {
  name: string | null;
  bio: string | null;
  community: string | null;
  avatarKey: string | null;
  /** Estado de su perfil de mentor, si tiene. */
  mentorStatus: string | null;
}

export interface AccountRepository {
  get(userId: string): Promise<AccountRecord | null>;
  update(userId: string, input: AccountInput): Promise<void>;
  setAvatarKey(userId: string, key: string | null): Promise<void>;
  /** Devuelve un perfil de mentor publicado a revisión (cambió algo visible). */
  sendMentorToReview(userId: string): Promise<void>;
}

export interface StoredFile {
  body: ReadableStream | Uint8Array;
  contentType: string;
}

export interface FileStorage {
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<StoredFile | null>;
  delete(key: string): Promise<void>;
}

export class AccountService {
  constructor(
    private readonly accounts: AccountRepository,
    /** null mientras R2 no esté activado. */
    private readonly files: FileStorage | null,
    private readonly hasher: Hasher,
  ) {}

  async get(userId: string): Promise<Account> {
    const a = await this.record(userId);
    return { name: a.name, bio: a.bio, community: a.community, avatarUrl: avatarUrl(a.avatarKey), photosEnabled: this.files !== null };
  }

  async update(userId: string, input: AccountInput) {
    await this.accounts.update(userId, input);
    return this.get(userId);
  }

  async setAvatar(userId: string, bytes: Uint8Array) {
    const files = this.storage();
    if (bytes.byteLength > MAX_AVATAR_BYTES) throw new DomainError("FILE_TOO_BIG", "La foto no puede pasar de 2 MB", 400);
    const type = detectImage(bytes);
    if (!type) throw new DomainError("FILE_TYPE", "Sube una imagen JPG, PNG o WebP", 400);

    const previous = (await this.record(userId)).avatarKey;
    const key = `avatars/${userId}/${this.hasher.id()}.${type.ext}`;
    await files.put(key, bytes, type.mime);
    await this.accounts.setAvatarKey(userId, key);
    await this.accounts.sendMentorToReview(userId);
    if (previous) await files.delete(previous);
    return this.get(userId);
  }

  async removeAvatar(userId: string) {
    const previous = (await this.record(userId)).avatarKey;
    if (previous) {
      await this.accounts.setAvatarKey(userId, null);
      await this.storage().delete(previous);
    }
    return this.get(userId);
  }

  async readAvatar(ownerId: string, file: string, viewer: UserRecord | null): Promise<StoredFile> {
    const owner = await this.accounts.get(ownerId);
    const key = `avatars/${ownerId}/${file}`;
    // Sin permiso se responde igual que si no existiera.
    if (!owner || owner.avatarKey !== key || !canViewAvatar(viewer, { id: ownerId, mentorStatus: owner.mentorStatus })) {
      throw notFound("Foto no encontrada");
    }
    const stored = await this.storage().get(key);
    if (!stored) throw notFound("Foto no encontrada");
    return stored;
  }

  private storage(): FileStorage {
    if (!this.files) throw new DomainError("PHOTOS_OFF", "Las fotos todavía no están disponibles", 409);
    return this.files;
  }

  private async record(userId: string) {
    const a = await this.accounts.get(userId);
    if (!a) throw notFound("Cuenta no encontrada");
    return a;
  }
}
