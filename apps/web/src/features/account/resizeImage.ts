const load = (file: File) =>
  createImageBitmap(file).catch(() => {
    throw new Error("No pudimos leer esa imagen. Prueba con una foto JPG o PNG.");
  });

/** Redibuja una zona de la imagen como JPEG. Al redibujar se pierden los metadatos (ubicación, etc.). */
function draw(image: ImageBitmap, sx: number, sy: number, sw: number, sh: number, w: number, h: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(image, sx, sy, sw, sh, 0, 0, w, h);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No se pudo preparar la imagen"))), "image/jpeg", 0.85),
  );
}

/** Foto de perfil: cuadrada, recortada al centro. */
export async function toSquareJpeg(file: File, size = 512) {
  const image = await load(file);
  const side = Math.min(image.width, image.height);
  const target = Math.min(size, side);
  return draw(image, (image.width - side) / 2, (image.height - side) / 2, side, side, target, target);
}

/** Afiche: conserva la forma original y solo reduce el tamaño. */
export async function toFittedJpeg(file: File, maxSide = 1400) {
  const image = await load(file);
  const scale = Math.min(1, maxSide / Math.max(image.width, image.height));
  return draw(image, 0, 0, image.width, image.height, Math.round(image.width * scale), Math.round(image.height * scale));
}
