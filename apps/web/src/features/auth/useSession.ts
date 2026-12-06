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
    /** Cuenta de gestión sin vida de estudiante ni de mentor: no se le muestran esas pantallas. */
    onlyStaff: !!user && user.roles.some((r) => STAFF_ROLES.includes(r)) && !user.roles.some((r) => r === "joven" || r === "mentor"),
    // Al cambiar de persona se descarta lo que quedó en caché de la anterior.
    refresh: () => qc.resetQueries(),
    logout: async () => {
      await api.logout();
      await qc.resetQueries();
    },
  };
}

/** Roles que pueden entrar al panel de gestión. */
export const STAFF_ROLES: Role[] = ["admin", "curador", "moderador"];
