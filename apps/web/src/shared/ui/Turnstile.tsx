import { useEffect, useRef } from "react";

interface TurnstileApi {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  remove(id: string): void;
}
declare global {
  interface Window { turnstile?: TurnstileApi }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let loading: Promise<void> | null = null;

function load() {
  loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => { loading = null; script.remove(); reject(new Error("turnstile")); };
    document.head.append(script);
  });
  return loading;
}

/**
 * Verificación "no soy un robot" de Cloudflare. Cada token sirve una sola vez:
 * para pedir otro, vuelve a montar el componente cambiando su `key`.
 */
export function Turnstile({ siteKey, action, onToken, onFail }: { siteKey: string; action: "login" | "codigo"; onToken: (token: string) => void; onFail: (code: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onToken, onFail });
  handlers.current = { onToken, onFail };

  useEffect(() => {
    let id: string | null = null;
    let gone = false;
    load().then(
      () => {
        if (gone || !box.current || !window.turnstile) return;
        id = window.turnstile.render(box.current, {
          sitekey: siteKey,
          action,
          language: "es",
          // El tamaño "flexible" mide 300 px como mínimo; en celulares angostos se usa el compacto.
          size: box.current.clientWidth < 300 ? "compact" : "flexible",
          theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
          callback: (token: string) => handlers.current.onToken(token),
          "expired-callback": () => handlers.current.onToken(""),
          "timeout-callback": () => handlers.current.onToken(""),
          // Devolver true indica que el error ya se muestra en la página; el widget sigue reintentando solo.
          "error-callback": (code: string) => {
            handlers.current.onFail(String(code));
            return true;
          },
          "unsupported-callback": () => handlers.current.onFail("navegador"),
        });
      },
      () => handlers.current.onFail("sin-conexion"),
    );
    return () => {
      gone = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [siteKey, action]);

  return <div ref={box} className="min-h-[65px]" />;
}
