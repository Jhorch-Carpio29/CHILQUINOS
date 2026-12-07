import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { useSession } from "../../features/auth/useSession";
import { Icon } from "../ui/Icon";

export function useUnread() {
  const { hasRole } = useSession();
  const notes = useQuery({ queryKey: ["notifications"], queryFn: api.notifications, enabled: hasRole("joven") });
  return notes.data?.items.filter((n) => !n.readAt).length ?? 0;
}

export function Bell() {
  const { hasRole } = useSession();
  const unread = useUnread();
  if (!hasRole("joven")) return null;
  return (
    <Link to="/avisos" className="relative rounded-full p-2 text-stone-600 hover:bg-stone-100" aria-label={`Mis avisos: ${unread} sin leer`}>
      <Icon name="bell" />
      {unread > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[11px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>}
    </Link>
  );
}
