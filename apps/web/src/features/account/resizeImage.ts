/** Recorta al centro y reduce a un cuadrado JPEG. Al redibujar se pierden los metadatos (ubicación, etc.). */
export async function toSquareJpeg(file: File, size = 512): Promise<Blob> {
  const image = await createImageBitmap(file).catch(() => {
    throw new Error("No pudimos leer esa imagen. Prueba con una foto JPG o PNG.");
  });
  const side = Math.min(image.width, image.height);
  const target = Math.min(size, side);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = target;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, target, target);
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, target, target);
  image.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("No se pudo preparar la foto"))), "image/jpeg", 0.85),
  );
}
