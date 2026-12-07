import { useFeedback } from "../../shared/ui/feedback";

/** Comparte el enlace público de un mentor (menú del celular o copiar). */
export function useShare() {
  const { toast } = useFeedback();
  return async (id: string) => {
    const url = `${location.origin}/mentores/${id}`;
    try {
      if (navigator.share) await navigator.share({ title: "Mentor en Chaski", url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Enlace copiado.");
      }
    } catch (error) {
      // Cerrar el menú de compartir no es un error.
      if ((error as Error).name !== "AbortError") toast("No se pudo compartir.", "error");
    }
  };
}
