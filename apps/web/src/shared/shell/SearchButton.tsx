import { useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { Icon, type IconName } from "../ui/Icon";

const plain = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

interface Hit { key: string; icon: IconName; title: string; hint: string; to: "/convocatorias/$id" | "/mentores/$id" | "/cursos/$id" | "/instituciones"; id?: string }

function Results({ term, close }: { term: string; close: () => void }) {
  const opportunities = useQuery({ queryKey: ["opportunities", "home"], queryFn: () => api.opportunities({}) });
  const institutions = useQuery({ queryKey: ["institutions"], queryFn: api.institutions });
  const mentors = useQuery({ queryKey: ["mentors"], queryFn: api.mentors });
  const courses = useQuery({ queryKey: ["courses"], queryFn: api.courses });
  const all: (Hit & { text: string })[] = [
    ...(courses.data?.items ?? []).map((c) => ({ key: c.id, icon: "cap" as const, title: c.title, hint: "Curso o servicio", to: "/cursos/$id" as const, id: c.id, text: `${c.title} ${c.summary} ${c.category}` })),
    ...(opportunities.data?.items ?? []).map((o) => ({ key: o.id, icon: "calendar" as const, title: o.title, hint: "Convocatoria", to: "/convocatorias/$id" as const, id: o.id, text: `${o.title} ${o.summary ?? ""} ${o.city ?? ""}` })),
    ...(institutions.data?.items ?? []).map((i) => ({ key: i.id, icon: "building" as const, title: i.name, hint: "Institución", to: "/instituciones" as const, text: `${i.name} ${i.city ?? ""}` })),
    ...(mentors.data?.items ?? []).map((m) => ({ key: m.id, icon: "users" as const, title: m.displayName, hint: `Mentor · ${m.career}`, to: "/mentores/$id" as const, id: m.id, text: `${m.displayName} ${m.career} ${m.institution}` })),
  ];
  const words = plain(term).split(/\s+/).filter(Boolean);
  const hits = all.filter((h) => words.every((w) => plain(h.text).includes(w))).slice(0, 8);

  if (!hits.length) return <p className="p-4 text-sm text-stone-500">{opportunities.isLoading ? "Buscando…" : "No encontramos nada con esas palabras."}</p>;
  return (
    <ul className="max-h-[50vh] overflow-y-auto p-2">
      {hits.map((h) => (
        <li key={h.key}>
          <Link to={h.to} params={h.id ? { id: h.id } : {}} onClick={close} className="flex items-center gap-3 rounded-xl p-3 hover:bg-clay-soft">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-clay-soft text-clay"><Icon name={h.icon} /></span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{h.title}</span>
              <span className="block truncate text-xs text-stone-500">{h.hint}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Buscador general: cursos, convocatorias, instituciones y mentores. */
export function SearchButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const show = () => { setTerm(""); setOpen(true); dialog.current?.showModal(); };
  const close = () => dialog.current?.close();
  return (
    <>
      <button type="button" aria-label="Buscar en Chaski" onClick={show} className="cursor-pointer rounded-full p-2 text-stone-600 hover:bg-stone-100"><Icon name="search" /></button>
      <dialog ref={dialog} onClose={() => setOpen(false)} onClick={(e) => e.target === dialog.current && close()} className="mx-auto mt-[12vh] w-[min(36rem,calc(100vw-1.5rem))] rounded-2xl border border-stone-200 p-0 shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm">
        <div className="flex items-center gap-3 border-b border-stone-200 px-4">
          <Icon name="search" className="h-5 w-5 text-stone-400" />
          <input aria-label="Qué buscas" autoFocus className="w-full bg-transparent py-4 text-sm outline-none" placeholder="Curso, beca, carrera, instituto, mentor…" value={term} onChange={(e) => setTerm(e.target.value)} />
          <button type="button" aria-label="Cerrar buscador" onClick={close} className="cursor-pointer text-stone-500"><Icon name="close" /></button>
        </div>
        {open && <Results term={term} close={close} />}
      </dialog>
    </>
  );
}
