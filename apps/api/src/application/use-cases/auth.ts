import type { Role } from "@chaski/contracts";
import { DomainError, forbidden, tooMany, unauthorized } from "../../domain/errors";
import type {
  Clock,
  CredentialRepository,
  Hasher,
  PasswordHasher,
  Mailer,
  OtpRepository,
  RateLimiter,
  SessionRepository,
  UserRecord,
  UserRepository,
} from "../ports";

export const OTP_TTL_MINUTES = 10;
/** Se renueva en cada visita: quien usa la web no vuelve a pedir código. */
export const SESSION_TTL_DAYS = 90;
const MAX_ATTEMPTS = 5;

export interface AuthDeps {
  users: UserRepository;
  otps: OtpRepository;
  sessions: SessionRepository;
  mailer: Mailer;
  clock: Clock;
  hasher: Hasher;
  limiter: RateLimiter;
  credentials: CredentialRepository;
  passwords: PasswordHasher;
  /** Correos que reciben automáticamente el rol admin. */
  adminEmails: string[];
}

const plus = (d: Date, ms: number) => new Date(d.getTime() + ms).toISOString();

export class AuthService {
  constructor(private readonly deps: AuthDeps) {}

  async requestOtp(rawEmail: string): Promise<void> {
    const email = rawEmail.trim().toLowerCase();
    const { limiter, hasher, otps, mailer, clock } = this.deps;
    if (!(await limiter.hit(`otp:${email}`, 3, 600))) throw tooMany();

    const code = hasher.randomDigits(6);
    const codeHash = await hasher.sha256(`${email}:${code}`);
    await otps.create(email, codeHash, plus(clock.now(), OTP_TTL_MINUTES * 60_000));
    try {
      await mailer.sendOtp(email, code);
    } catch (error) {
      console.error(error);
      throw new DomainError("MAIL_FAILED", "No pudimos enviar el correo. Inténtalo más tarde.", 500);
    }
  }

  async verifyOtp(rawEmail: string, code: string): Promise<{ token: string; user: UserRecord }> {
    const email = rawEmail.trim().toLowerCase();
    await this.consumeOtp(email, code);
    return this.openSession(await this.findOrCreate(email), email);
  }

  /** Crea la cuenta o cambia la contraseña. Cierra las sesiones que hubiera. */
  async register(input: { email: string; code: string; password: string; name?: string; as?: "joven" | "mentor" }) {
    const email = input.email.trim().toLowerCase();
    const { users, credentials, passwords, sessions } = this.deps;
    await this.consumeOtp(email, input.code);
    let user = await this.findOrCreate(email);
    await credentials.setPassword(user.id, await passwords.hash(input.password));
    if (input.name && !user.name) {
      await users.setName(user.id, input.name);
      user = { ...user, name: input.name };
    }
    await sessions.deleteAll(user.id);
    return this.openSession(user, email, input.as);
  }

  async login(rawEmail: string, password: string) {
    const email = rawEmail.trim().toLowerCase();
    const { limiter, users, credentials, passwords } = this.deps;
    if (!(await limiter.hit(`login:${email}`, 8, 900))) throw tooMany("Demasiados intentos. Espera unos minutos.");
    const user = await users.findByEmail(email);
    const stored = user ? await credentials.passwordHash(user.id) : null;
    const ok = await passwords.verify(password, stored);
    if (!user || !ok) throw unauthorized("Correo o contraseña incorrectos");
    return this.openSession(user, email);
  }

  /** Suspender expulsa de inmediato de todos los dispositivos. */
  async setBlocked(userId: string, blocked: boolean): Promise<void> {
    await this.deps.users.setBlocked(userId, blocked);
    if (blocked) await this.deps.sessions.deleteAll(userId);
  }

  private async consumeOtp(email: string, code: string): Promise<void> {
    const { otps, hasher, clock } = this.deps;
    const now = clock.now().toISOString();
    const active = await otps.findActive(email, now);
    if (!active || active.attempts >= MAX_ATTEMPTS) throw unauthorized("Código inválido o vencido");
    if ((await hasher.sha256(`${email}:${code}`)) !== active.codeHash) {
      await otps.incrementAttempts(active.id);
      throw unauthorized("Código inválido o vencido");
    }
    await otps.markUsed(active.id, now);
  }

  private async findOrCreate(email: string) {
    return (await this.deps.users.findByEmail(email)) ?? (await this.deps.users.create(email));
  }

  private async openSession(found: UserRecord, email: string, wanted?: "joven" | "mentor"): Promise<{ token: string; user: UserRecord }> {
    if (found.blocked) throw forbidden("Tu cuenta está suspendida. Escribe al administrador.");
    const { hasher, sessions, clock } = this.deps;
    const user = await this.ensureRoles(found, email, wanted);
    const token = hasher.randomToken();
    await sessions.create(await hasher.sha256(token), user.id, plus(clock.now(), SESSION_TTL_DAYS * 86_400_000));
    return { token, user };
  }

  async authenticate(token: string | undefined): Promise<UserRecord | null> {
    if (!token) return null;
    const hash = await this.deps.hasher.sha256(token);
    return this.deps.sessions.findUser(hash, this.deps.clock.now().toISOString());
  }

  /** Corre el vencimiento de una sesión válida. */
  async renew(token: string): Promise<void> {
    const { hasher, sessions, clock } = this.deps;
    await sessions.extend(await hasher.sha256(token), plus(clock.now(), SESSION_TTL_DAYS * 86_400_000));
  }

  async logout(token: string | undefined): Promise<void> {
    if (!token) return;
    await this.deps.sessions.delete(await this.deps.hasher.sha256(token));
  }

  /**
   * Los correos configurados son solo administradores. El resto empieza como estudiante o mentor, según elija,
   * y desde entonces mandan los roles que decida el admin (no se vuelven a agregar solos).
   */
  private async ensureRoles(user: UserRecord, email: string, wanted: "joven" | "mentor" = "joven"): Promise<UserRecord> {
    const isOwner = this.deps.adminEmails.includes(email);
    const role: Role | null = isOwner ? (user.roles.includes("admin") ? null : "admin") : user.roles.length ? null : wanted;
    if (!role) return user;
    await this.deps.users.addRole(user.id, role);
    return { ...user, roles: [...new Set([...user.roles, role])] };
  }
}
