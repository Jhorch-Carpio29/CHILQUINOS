import { useLayoutEffect } from "react";
import { Outlet, useRouterState } from "@tanstack/react-router";
import { useSession } from "../features/auth/useSession";
import { ChatWidget } from "../features/chat/ChatWidget";
import { useArea } from "./area";
import { AppShell } from "./shell/AppShell";
import { PublicShell } from "./shell/PublicShell";

/** Páginas que siempre se ven como sitio público, haya sesión o no. */
const ALWAYS_PUBLIC = ["/", "/ingresar", "/autorizar"];

export function Layout() {
  const { user, onlyStaff } = useSession();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const area = useArea();
  useLayoutEffect(() => {
    document.documentElement.dataset.role = area;
  }, [area]);

  // Una cuenta solo de gestión ve el resto del sitio como visitante: sin menú de estudiante.
  const inside = !!user && !ALWAYS_PUBLIC.includes(path) && !(onlyStaff && area === "publico");
  const outlet = <Outlet />;

  return (
    <>
      {inside ? <AppShell area={area}>{outlet}</AppShell> : <PublicShell>{outlet}</PublicShell>}
      {area !== "admin" && !onlyStaff && <ChatWidget />}
    </>
  );
}
