import { useState } from "react";

const SIZES = { sm: "h-9 w-9 text-sm", md: "h-14 w-14 text-xl", lg: "h-28 w-28 text-4xl" };

export function Avatar({ src, name, size = "md", className = "" }: { src: string | null | undefined; name: string; size?: keyof typeof SIZES; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const base = `${SIZES[size]} shrink-0 rounded-full ${className}`;
  if (src && failed !== src) {
    return <img src={src} alt={`Foto de ${name}`} onError={() => setFailed(src)} className={`${base} object-cover`} />;
  }
  return (
    <span aria-hidden="true" className={`${base} flex items-center justify-center bg-gradient-to-br from-amber-200 to-orange-300 font-bold text-clay-dark`}>
      {name.trim().slice(0, 1).toUpperCase() || "?"}
    </span>
  );
}
