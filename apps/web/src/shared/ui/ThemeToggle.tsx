import { useState } from "react";
import { Icon } from "./Icon";

export function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.classList.contains("dark"));
  const toggle = () => {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    try {
      localStorage.setItem("chaski-theme", next ? "dark" : "light");
    } catch {
      // Sin almacenamiento (modo privado estricto): el tema dura lo que dure la pestaña.
    }
    setDark(next);
  };
  const label = dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro";
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className="cursor-pointer rounded-full p-2 text-stone-600 hover:bg-stone-100">
      <Icon name={dark ? "sun" : "moon"} />
    </button>
  );
}
