import type { DocumentKind } from "@chaski/contracts";
import { DomainError } from "./errors";
import { detectImage, MAX_IMAGE_BYTES, type ImageType } from "./image";

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
export const MAX_DOCUMENTS = 6;

export type DocumentType = ImageType | { ext: "pdf"; mime: "application/pdf" };

const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

/** Reconoce el archivo por sus primeros bytes: solo PDF o imagen. */
export function readDocument(bytes: Uint8Array): DocumentType {
  if (bytes.byteLength > MAX_DOCUMENT_BYTES) throw new DomainError("FILE_TOO_BIG", "El archivo no puede pasar de 5 MB", 400);
  if (PDF.every((v, i) => bytes[i] === v)) return { ext: "pdf", mime: "application/pdf" };
  const image = detectImage(bytes);
  if (!image) throw new DomainError("FILE_TYPE", "Sube un PDF o una imagen JPG, PNG o WebP", 400);
  if (bytes.byteLength > MAX_IMAGE_BYTES) throw new DomainError("FILE_TOO_BIG", "La imagen no puede pasar de 2 MB", 400);
  return image;
}

/** La constancia de estudios trae datos personales: nunca se comparte, solo sirve para verificar. */
export const canBeShared = (kind: DocumentKind) => kind !== "constancia";

/** Documentos que demuestran estudios cuando moderación los verifica. */
export const provesStudies = (kind: DocumentKind) => kind === "constancia" || kind === "titulo";
