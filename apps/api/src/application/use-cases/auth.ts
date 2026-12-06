import type { Role } from "@chaski/contracts";
import { DomainError, tooMany, unauthorized } from "../../domain/errors";
import type {
  Clock,
  Hasher,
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
    const { otps, hasher, clock, users, sessions } = this.deps;
    const now = clock.now();

    const active = await otps.findActive(email, now.toISOString());
    if (!active || active.attempts >= MAX_ATTEMPTS) throw unauthorized("Código inválido o vencido");

    const candidate = await hasher.sha256(`${email}:${code}`);
    if (candidate !== active.codeHash) {
      await otps.incrementAttempts(active.id);
      throw unauthorized("Código inválido o vencido");
    }
    await otps.markUsed(active.id, now.toISOString());

    let user = await users.findByEmail(email);
    if (!user) user = await users.create(email);
    user = await this.ensureRoles(user, email);

    const token = hasher.randomToken();
    await sessions.create(
      await hasher.sha256(token),
      user.id,
      plus(now, SESSION_TTL_DAYS * 86_400_000),
    );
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
   * Los correos configurados son solo administradores. El resto empieza como estudiante,
   * y desde entonces mandan los roles que decida el admin (no se vuelven a agregar solos).
   */
  private async ensureRoles(user: UserRecord, email: string): Promise<UserRecord> {
    const isOwner = this.deps.adminEmails.includes(email);
    const role: Role | null = isOwner ? (user.roles.includes("admin") ? null : "admin") : user.roles.length ? null : "joven";
    if (!role) return user;
    await this.deps.users.addRole(user.id, role);
    return { ...user, roles: [...new Set([...user.roles, role])] };
  }
}
