import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Icon } from "../../shared/ui/Icon";

/** Comunicados vigentes del administrador. El servidor ya filtra según quién mira. */
export function Announcements() {
  const posts = useQuery({ queryKey: ["site-posts"], queryFn: api.sitePosts });
  const items = posts.data?.items.filter((p) => p.kind === "aviso") ?? [];
  if (!items.length) return null;
  return (
    <section aria-label="Comunicados" className="grid gap-3 md:grid-cols-2">
      {items.slice(0, 4).map((p) => (
        <article key={p.id} className="card flex gap-4 border-l-4 border-l-clay last:odd:md:col-span-2">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-clay-soft text-clay"><Icon name="megaphone" className="h-6 w-6" /></span>
          <div className="min-w-0">
            <h2 className="font-bold">{p.title}</h2>
            <p className="whitespace-pre-line text-sm text-stone-600">{p.body}</p>
          </div>
        </article>
      ))}
    </section>
  );
}
