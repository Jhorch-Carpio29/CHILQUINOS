import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { PhotoPlace } from "@chaski/contracts";
import { api } from "../../api/client";
import { useFeedback } from "../../shared/ui/feedback";
import { toFittedJpeg } from "../account/resizeImage";

/** Sube una o varias fotos al carrusel del inicio o a la pantalla de ingreso. */
export function useUploadPhotos(place: PhotoPlace = "portada") {
  const qc = useQueryClient();
  const { toast } = useFeedback();
  return useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) await api.addSitePhoto(await toFittedJpeg(file, 1600), "", place);
      return files.length;
    },
    onSuccess: (n) => toast(`${n === 1 ? "Foto publicada" : `${n} fotos publicadas`} en ${place === "ingreso" ? "el ingreso" : "el inicio"}.`),
    onError: (e: Error) => toast(e.message, "error"),
    onSettled: () => qc.invalidateQueries({ queryKey: [place === "ingreso" ? "login-photos" : "site-photos"] }),
  });
}
