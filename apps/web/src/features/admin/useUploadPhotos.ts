import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { PhotoPlace } from "@chaski/contracts";
import { api } from "../../api/client";
import { useFeedback } from "../../shared/ui/feedback";
import { toFittedJpeg, toSquareJpeg } from "../account/resizeImage";

const WHERE: Record<PhotoPlace, { key: string; name: string }> = {
  portada: { key: "site-photos", name: "el inicio" },
  ingreso: { key: "login-photos", name: "el ingreso" },
  logo: { key: "logo-photos", name: "el logo" },
};

/** Sube una o varias fotos al inicio, a la pantalla de ingreso o al logo. */
export function useUploadPhotos(place: PhotoPlace = "portada") {
  const qc = useQueryClient();
  const { toast } = useFeedback();
  return useMutation({
    mutationFn: async (files: File[]) => {
      for (const file of files) await api.addSitePhoto(place === "logo" ? await toSquareJpeg(file, 256) : await toFittedJpeg(file, 1600), "", place);
      return files.length;
    },
    onSuccess: (n) => toast(`${n === 1 ? "Foto publicada" : `${n} fotos publicadas`} en ${WHERE[place].name}.`),
    onError: (e: Error) => toast(e.message, "error"),
    onSettled: () => qc.invalidateQueries({ queryKey: [WHERE[place].key] }),
  });
}
