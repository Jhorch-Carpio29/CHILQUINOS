import { bodyLimit } from "hono/body-limit";
import type { ByteRange, StoredFile } from "../../application/ports";
import { DomainError } from "../../domain/errors";
import { MAX_DOCUMENT_BYTES } from "../../domain/document";
import { MAX_IMAGE_BYTES } from "../../domain/image";
import { MAX_UPLOAD_BYTES } from "../../domain/media";

const limit = (maxSize: number, message: string) =>
  bodyLimit({
    maxSize,
    onError: () => {
      throw new DomainError("FILE_TOO_BIG", message, 400);
    },
  });

export const imageLimit = limit(MAX_IMAGE_BYTES, "La imagen no puede pasar de 2 MB");
export const documentLimit = limit(MAX_DOCUMENT_BYTES, "El archivo no puede pasar de 5 MB");
export const uploadLimit = limit(MAX_UPLOAD_BYTES, "El archivo no puede pasar de 40 MB");

/** Cabecera Range de un solo tramo, como la que mandan los reproductores de video. */
export function parseRange(header: string | undefined): ByteRange | undefined {
  const match = /^bytes=(\d*)-(\d*)$/.exec(header ?? "");
  if (!match) return undefined;
  const [, from, to] = match;
  if (!from) return to && Number(to) > 0 ? { suffix: Number(to) } : undefined;
  const offset = Number(from);
  if (!to) return { offset };
  return Number(to) >= offset ? { offset, length: Number(to) - offset + 1 } : undefined;
}

export const sendFile = (file: StoredFile, cacheControl: string, downloadName?: string) => {
  const headers = new Headers({ "content-type": file.contentType, "cache-control": cacheControl, "x-content-type-options": "nosniff" });
  if (downloadName) headers.set("content-disposition", `attachment; filename*=UTF-8''${encodeURIComponent(downloadName)}`);
  if (file.size !== undefined) {
    headers.set("accept-ranges", "bytes");
    if (file.range) {
      headers.set("content-range", `bytes ${file.range.start}-${file.range.end}/${file.size}`);
      headers.set("content-length", String(file.range.end - file.range.start + 1));
    }
  }
  return new Response(file.body as BodyInit, { status: file.range ? 206 : 200, headers });
};
