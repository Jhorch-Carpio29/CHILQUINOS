import type { Institution } from "@chaski/contracts";

export const INSTITUTION_TYPES: Record<Institution["type"], string> = {
  universidad: "Universidad",
  instituto: "Instituto",
  cetpro: "CETPRO",
  entidad: "Entidad",
  otro: "Otro",
};
