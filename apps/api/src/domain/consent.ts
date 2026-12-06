/** Un joven puede contactar mentores si es mayor de edad o su tutor dio consentimiento. */
export interface ConsentInfo {
  birthYear: number | null;
  guardianConsentAt: string | null;
}

/**
 * Solo conocemos el año de nacimiento: se considera adulto únicamente a quien
 * con seguridad ya cumplió 18 (diferencia de años mayor que 18).
 */
export function isSurelyAdult(birthYear: number | null, now: Date): boolean {
  return birthYear !== null && now.getUTCFullYear() - birthYear > 18;
}

export function contactBlockedReason(info: ConsentInfo | null, now: Date): string | null {
  if (!info || info.birthYear === null) {
    return "Completa tu perfil (año de nacimiento) para contactar mentores.";
  }
  if (isSurelyAdult(info.birthYear, now)) return null;
  if (info.guardianConsentAt) return null;
  return "Necesitamos la autorización de tu tutor para que puedas contactar mentores.";
}
