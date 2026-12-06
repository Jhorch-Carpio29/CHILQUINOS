import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { Role } from "@chaski/contracts";
import { api } from "../../api/client";

export function useSession() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["session"], queryFn: api.session, staleTime: 5 * 60_000 });
  const user = q.data?.user ?? null;
  return {
    user,
    loading: q.isLoading,
    hasRole: (...roles: Role[]) => !!user && roles.some((r) => user.roles.includes(r)),
    refresh: () => qc.invalidateQueries({ queryKey: ["session"] }),
    logout: async () => {
      await api.logout();
      await qc.invalidateQueries({ queryKey: ["session"] });
    },
  };
}

/** Roles que pueden entrar al panel de gestión. */
export const STAFF_ROLES: Role[] = ["admin", "curador", "moderador"];
