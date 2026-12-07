import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { useFeedback } from "../../shared/ui/feedback";
import { toFittedJpeg } from "../account/resizeImage";

/** Sube una o varias fotos al carrusel del inicio. */
export function useUploadPhotos() {
  const qc = useQueryClient();
  const { toast } = useFeedback();
  return useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) await api.addSitePhoto(await toFittedJpeg(file, 1600), "");
      return files.length;
    },
    onSuccess: (n) => toast(n === 1 ? "Foto publicada en el inicio." : `${n} fotos publicadas en el inicio.`),
    onError: (e: Error) => toast(e.message, "error"),
    onSettled: () => qc.invalidateQueries({ queryKey: ["site-photos"] }),
  });
}
