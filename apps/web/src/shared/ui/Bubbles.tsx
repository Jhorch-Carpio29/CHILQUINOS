const BUBBLES = [
  "left-[4%] top-[10%] h-24 w-24 bg-white/10",
  "left-[38%] -top-8 h-40 w-40 bg-amber-300/15",
  "right-[8%] top-[18%] h-16 w-16 bg-white/15",
  "right-[26%] bottom-[8%] h-28 w-28 bg-orange-300/20",
  "left-[16%] -bottom-10 h-36 w-36 bg-white/10",
  "right-[2%] bottom-[30%] h-10 w-10 bg-amber-200/30",
];

/** Burbujas decorativas; el contenedor debe ser "relative overflow-hidden". */
export function Bubbles() {
  return (
    <div aria-hidden="true">
      {BUBBLES.map((b, i) => <span key={b} className={`bubble ${b}`} style={{ animationDelay: `${i * -1.4}s`, animationDuration: `${8 + i}s` }} />)}
    </div>
  );
}
