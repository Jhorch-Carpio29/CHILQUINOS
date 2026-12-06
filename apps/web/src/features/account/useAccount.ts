import { useQuery } from "@tanstack/react-query";
import { api } from "../../api/client";
import { useSession } from "../auth/useSession";

export function useAccount() {
  const { user } = useSession();
  const q = useQuery({ queryKey: ["account", user?.id], queryFn: api.account, enabled: !!user });
  const account = q.data ?? null;
  return { account, displayName: account?.name || user?.email.split("@")[0] || "" };
}
