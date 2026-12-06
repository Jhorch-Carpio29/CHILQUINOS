import type { Profile, ProfileInput } from "@chaski/contracts";
import { DomainError, notFound } from "../../domain/errors";
import { isSurelyAdult } from "../../domain/consent";
import { buildRoute } from "../../domain/route";
import type { Clock, Hasher, Mailer } from "../ports";
import type { CatalogService } from "./catalog";

export interface ProfileRepository {
  get(userId: string): Promise<Profile | null>;
  save(userId: string, profile: Profile): Promise<void>;
  createGuardianRequest(tokenHash: string, userId: string, email: string, expiresAt: string): Promise<void>;
  /** Marca el consentimiento si el token es válido. Devuelve false si no lo es. */
  consumeGuardianRequest(tokenHash: string, now: string): Promise<boolean>;
}

const EMPTY: Profile = {
  birthYear: null,
  schoolYear: null,
  interests: [],
  monthlyBudgetPen: null,
  wantsToLeave: null,
  guardianEmail: null,
  guardianConsentAt: null,
};

export class ProfileService {
  constructor(
    private readonly repo: ProfileRepository,
    private readonly catalog: CatalogService,
    private readonly mailer: Mailer,
    private readonly clock: Clock,
    private readonly hasher: Hasher,
    private readonly appOrigin: string,
  ) {}

  async get(userId: string): Promise<Profile> {
    return (await this.repo.get(userId)) ?? EMPTY;
  }

  async save(userId: string, userEmail: string, input: ProfileInput): Promise<Profile> {
    const current = await this.get(userId);
    const guardianEmail = input.guardianEmail?.trim().toLowerCase() ?? null;
    if (guardianEmail && guardianEmail === userEmail) {
      throw new DomainError("GUARDIAN_SAME_EMAIL", "El correo del tutor debe ser distinto al tuyo");
    }
    const profile: Profile = {
      ...input,
      guardianEmail,
      // Cambiar de tutor anula la autorización anterior.
      guardianConsentAt: guardianEmail === current.guardianEmail ? current.guardianConsentAt : null,
    };
    await this.repo.save(userId, profile);

    const minor = profile.birthYear !== null && !isSurelyAdult(profile.birthYear, this.clock.now());
    if (minor && guardianEmail && !profile.guardianConsentAt) {
      await this.requestConsent(userId, userEmail, guardianEmail);
    }
    return profile;
  }

  async confirmConsent(token: string): Promise<void> {
    const ok = await this.repo.consumeGuardianRequest(
      await this.hasher.sha256(token),
      this.clock.now().toISOString(),
    );
    if (!ok) throw notFound("El enlace no es válido o ya venció");
  }

  async route(userId: string) {
    const profile = await this.get(userId);
    const { items } = await this.catalog.list({});
    return { items: buildRoute(profile, items, this.clock.now()) };
  }

  private async requestConsent(userId: string, youthEmail: string, guardianEmail: string) {
    const token = this.hasher.randomToken();
    const expires = new Date(this.clock.now().getTime() + 7 * 86_400_000).toISOString();
    await this.repo.createGuardianRequest(await this.hasher.sha256(token), userId, guardianEmail, expires);
    const link = `${this.appOrigin}/autorizar?token=${token}`;
    const safeEmail = youthEmail.replace(/[<>&"]/g, "");
    try {
      await this.mailer.send(
        guardianEmail,
        "Autorización para Chaski",
        `<p>${safeEmail} quiere contactar mentores en Chaski y te indicó como su tutor.</p><p><a href="${link}">Revisar y autorizar</a> (vence en 7 días). Si no reconoces esta solicitud, ignora este correo.</p>`,
      );
    } catch (error) {
      // El perfil ya se guardó; un fallo del proveedor no debe romper el flujo.
      console.error("No se pudo enviar la autorización", error);
    }
  }
}
