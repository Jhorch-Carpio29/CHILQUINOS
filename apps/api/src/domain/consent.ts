/** Un joven puede contactar mentores si es mayor de edad o su tutor dio consentimiento. */
export interface ConsentInfo {
  birthYear: number | null;
  guardianConsentAt: string | null;
}

export function contactBlockedReason(info: ConsentInfo | null, now: Date): string | null {
  if (!info || info.birthYear === null) {
    return "Completa tu perfil (año de nacimiento) para contactar mentores.";
  }
  const age = now.getUTCFullYear() - info.birthYear;
  if (age >= 18) return null;
  if (info.guardianConsentAt) return null;
  return "Necesitamos la autorización de tu tutor para que puedas contactar mentores.";
}
