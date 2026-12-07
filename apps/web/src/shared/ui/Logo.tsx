import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";

/**
 * Imagen que acompaña al nombre "Chaski". El administrador puede subir las suyas;
 * si hay varias cambian solas. Sin ninguna se usa el dibujo de los cerros.
 */
export function Logo({ className = "h-9 w-9" }: { className?: string }) {
  const photos = useQuery({ queryKey: ["logo-photos"], queryFn: api.logoPhotos }).data?.items ?? [];
  const [index, setIndex] = useState(0);
  const count = photos.length;

  useEffect(() => {
    if (count < 2) return;
    const timer = setInterval(() => setIndex((i) => i + 1), 3500);
    return () => clearInterval(timer);
  }, [count]);

  if (!count) return <img src="/favicon.svg" alt="" className={`shrink-0 ${className}`} />;
  return (
    <span className={`relative block shrink-0 overflow-hidden rounded-xl ${className}`}>
      {photos.map((p, i) => (
        <img key={p.id} src={p.url} alt="" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${i === index % count ? "opacity-100" : "opacity-0"}`} />
      ))}
    </span>
  );
}
