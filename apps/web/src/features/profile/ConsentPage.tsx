import { useMutation } from "@tanstack/react-query";
import { api } from "../../api/client";

/** Página a la que llega el tutor desde el correo. Requiere un clic explícito. */
export function ConsentPage() {
  const token = new URLSearchParams(window.location.search).get("token") ?? "";
  const confirm = useMutation({ mutationFn: api.confirmConsent });
  return (
    <div className="card mx-auto max-w-lg text-center">
      <h1 className="text-2xl font-extrabold">Autorización del tutor</h1>
      {confirm.isSuccess ? (
        <p className="mt-3 text-green-700">Gracias. La autorización quedó registrada.</p>
      ) : (
        <>
          <p className="mt-3 text-stone-600">
            Al autorizar, el estudiante que te indicó como tutor podrá ver el botón para escribir por WhatsApp a mentores
            revisados por el equipo de Chaski. Las conversaciones ocurren en WhatsApp, fuera de esta plataforma.
          </p>
          <button className="btn mt-5" disabled={!token || confirm.isPending} onClick={() => confirm.mutate(token)}>
            Sí, autorizo
          </button>
          {!token && <p className="mt-3 text-sm text-red-700">El enlace está incompleto.</p>}
          {confirm.isError && <p className="mt-3 text-sm text-red-700">{confirm.error.message}</p>}
        </>
      )}
    </div>
  );
}
