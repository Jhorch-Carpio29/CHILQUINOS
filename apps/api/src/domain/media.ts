import { DomainError } from "./errors";
import { detectImage } from "./image";

/** Archivos grandes (videos, libros, diapositivas). Para videos más largos se usa un enlace de YouTube. */
export const MAX_UPLOAD_BYTES = 40 * 1024 * 1024;

export interface MediaType {
  ext: string;
  mime: string;
  /** Se puede abrir en el navegador; si no, se descarga. */
  inline: boolean;
}

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v);

const OFFICE_ZIP: Record<string, string> = {
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  epub: "application/epub+zip",
  zip: "application/zip",
};
const OFFICE_OLD: Record<string, string> = {
  ppt: "application/vnd.ms-powerpoint",
  doc: "application/msword",
  xls: "application/vnd.ms-excel",
};

export function detectVideo(bytes: Uint8Array): MediaType | null {
  if (startsWith(bytes, [0x66, 0x74, 0x79, 0x70], 4)) return { ext: "mp4", mime: "video/mp4", inline: true };
  if (startsWith(bytes, [0x1a, 0x45, 0xdf, 0xa3])) return { ext: "webm", mime: "video/webm", inline: true };
  return null;
}

const checkSize = (bytes: Uint8Array) => {
  if (!bytes.byteLength) throw new DomainError("FILE_TYPE", "El archivo está vacío", 400);
  if (bytes.byteLength > MAX_UPLOAD_BYTES) throw new DomainError("FILE_TOO_BIG", "El archivo no puede pasar de 40 MB", 400);
};

/**
 * Material de un curso. El contenido manda: el nombre solo distingue entre formatos de Office,
 * que por dentro son iguales. Nunca se acepta HTML ni SVG.
 */
export function readMaterialFile(bytes: Uint8Array, name: string): MediaType {
  checkSize(bytes);
  if (startsWith(bytes, [0x25, 0x50, 0x44, 0x46])) return { ext: "pdf", mime: "application/pdf", inline: true };
  const image = detectImage(bytes);
  if (image) return { ...image, inline: true };
  const video = detectVideo(bytes);
  if (video) return video;
  const ext = name.toLowerCase().split(".").pop() ?? "";
  const table = startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]) ? OFFICE_ZIP : startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0]) ? OFFICE_OLD : null;
  const mime = table?.[ext];
  if (!mime) throw new DomainError("FILE_TYPE", "Sube PDF, PowerPoint, Word, Excel, EPUB, ZIP, imagen o video MP4/WebM", 400);
  return { ext, mime, inline: false };
}

/** Foto (hasta 2 MB) o video (hasta 40 MB) para la galería. */
export function readGalleryFile(bytes: Uint8Array): MediaType & { kind: "foto" | "video" } {
  checkSize(bytes);
  const video = detectVideo(bytes);
  if (video) return { ...video, kind: "video" };
  const image = detectImage(bytes);
  if (!image || bytes.byteLength > 2 * 1024 * 1024) throw new DomainError("FILE_TYPE", "Sube una foto JPG, PNG o WebP (2 MB) o un video MP4/WebM", 400);
  return { ...image, inline: true, kind: "foto" };
}

/** Identificador de un video de YouTube, o null si el enlace no es de YouTube. */
export function youtubeId(link: string): string | null {
  let url: URL;
  try {
    url = new URL(link);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, "");
  let id: string | null = null;
  if (host === "youtu.be") id = url.pathname.slice(1);
  else if (host === "youtube.com") id = url.searchParams.get("v") ?? /^\/(?:shorts|embed|live)\/([^/]+)/.exec(url.pathname)?.[1] ?? null;
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
