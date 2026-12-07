import type { AuditEntry, Role, Stats } from "@chaski/contracts";

export interface UserRecord {
  id: string;
  email: string;
  name: string | null;
  roles: Role[];
  createdAt: string;
  blocked?: boolean;
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  create(email: string): Promise<UserRecord>;
  count(): Promise<number>;
  addRole(userId: string, role: Role): Promise<void>;
  setRoles(userId: string, roles: Role[]): Promise<void>;
  list(): Promise<UserRecord[]>;
  /** Clave de la foto por usuario, solo de quienes tienen. */
  avatarKeys(): Promise<Map<string, string>>;
  setName(userId: string, name: string): Promise<void>;
  setBlocked(userId: string, blocked: boolean): Promise<void>;
}

export interface CredentialRepository {
  passwordHash(userId: string): Promise<string | null>;
  setPassword(userId: string, hash: string): Promise<void>;
}

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  /** Con `stored` nulo hace el mismo trabajo y devuelve false, para no revelar qué correos existen. */
  verify(password: string, stored: string | null): Promise<boolean>;
}

export interface OtpRepository {
  create(email: string, codeHash: string, expiresAt: string): Promise<void>;
  /** Último código vigente sin usar. */
  findActive(email: string, now: string): Promise<{ id: string; codeHash: string; attempts: number } | null>;
  incrementAttempts(id: string): Promise<void>;
  markUsed(id: string, now: string): Promise<void>;
}

export interface SessionRepository {
  create(tokenHash: string, userId: string, expiresAt: string): Promise<void>;
  findUser(tokenHash: string, now: string): Promise<UserRecord | null>;
  extend(tokenHash: string, expiresAt: string): Promise<void>;
  delete(tokenHash: string): Promise<void>;
  deleteAll(userId: string): Promise<void>;
}

export interface Mailer {
  sendOtp(to: string, code: string): Promise<void>;
  send(to: string, subject: string, html: string): Promise<void>;
}

export interface Clock {
  now(): Date;
}

export interface Hasher {
  sha256(value: string): Promise<string>;
  randomToken(bytes?: number): string;
  randomDigits(length: number): string;
  id(): string;
}

export interface RateLimiter {
  /** true si todavía puede intentar. */
  hit(key: string, limit: number, windowSeconds: number): Promise<boolean>;
}

export interface AuditLog {
  record(entry: { actorId: string | null; action: string; entity: string; entityId?: string; detail?: unknown }): Promise<void>;
}

export interface StoredFile {
  body: ReadableStream | Uint8Array;
  contentType: string;
  /** Tamaño total del archivo. */
  size?: number;
  /** Trozo entregado (los videos se piden por partes). */
  range?: { start: number; end: number };
}

export type ByteRange = { offset: number; length?: number } | { suffix: number };

export interface FileStorage {
  put(key: string, bytes: Uint8Array, contentType: string): Promise<void>;
  get(key: string, range?: ByteRange): Promise<StoredFile | null>;
  delete(key: string): Promise<void>;
}

export interface AuditReader {
  recent(limit: number): Promise<AuditEntry[]>;
}

export interface StatsReader {
  overview(now: Date): Promise<Stats>;
}

export interface BotVerifier {
  /** Lanza un error si el token no demuestra que detrás hay una persona. */
  verify(token: string | undefined, action: "login" | "codigo", ip: string | undefined): Promise<void>;
}
