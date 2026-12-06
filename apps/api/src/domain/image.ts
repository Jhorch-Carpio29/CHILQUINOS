import { DomainError } from "./errors";

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export interface ImageType {
  ext: "jpg" | "png" | "webp";
  mime: "image/jpeg" | "image/png" | "image/webp";
}

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);

/** Reconoce la imagen por sus primeros bytes: no se confía en lo que declara el cliente. */
export function detectImage(bytes: Uint8Array): ImageType | null {
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return { ext: "jpg", mime: "image/jpeg" };
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { ext: "png", mime: "image/png" };
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

/** Valida tamaño y tipo de una imagen subida. */
export function readImage(bytes: Uint8Array): ImageType {
  if (bytes.byteLength > MAX_IMAGE_BYTES) throw new DomainError("FILE_TOO_BIG", "La imagen no puede pasar de 2 MB", 400);
  const type = detectImage(bytes);
  if (!type) throw new DomainError("FILE_TYPE", "Sube una imagen JPG, PNG o WebP", 400);
  return type;
}

export const fileUrl = (key: string | null) => (key ? `/v1/files/${key}` : null);
