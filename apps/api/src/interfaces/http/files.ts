import { bodyLimit } from "hono/body-limit";
import type { StoredFile } from "../../application/ports";
import { DomainError } from "../../domain/errors";
import { MAX_DOCUMENT_BYTES } from "../../domain/document";
import { MAX_IMAGE_BYTES } from "../../domain/image";

export const imageLimit = bodyLimit({
  maxSize: MAX_IMAGE_BYTES,
  onError: () => {
    throw new DomainError("FILE_TOO_BIG", "La imagen no puede pasar de 2 MB", 400);
  },
});

export const documentLimit = bodyLimit({
  maxSize: MAX_DOCUMENT_BYTES,
  onError: () => {
    throw new DomainError("FILE_TOO_BIG", "El archivo no puede pasar de 5 MB", 400);
  },
});

export const sendFile = (file: StoredFile, cacheControl: string) =>
  new Response(file.body as BodyInit, {
    headers: { "content-type": file.contentType, "cache-control": cacheControl, "x-content-type-options": "nosniff" },
  });
