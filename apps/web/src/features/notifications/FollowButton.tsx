import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../api/client";
import { useSession } from "../auth/useSession";

export function FollowButton({ opportunityId }: { opportunityId: string }) {
  const { user, hasRole } = useSession();
  const qc = useQueryClient();
  const follows = useQuery({ queryKey: ["follows"], queryFn: api.follows, enabled: hasRole("joven") });
  const following = follows.data?.ids.includes(opportunityId) ?? false;
  const toggle = useMutation({
    mutationFn: () => (following ? api.unfollow(opportunityId) : api.follow(opportunityId)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["follows"] }),
  });
  if (!user) return <span className="text-sm text-stone-500">Ingresa para recibir avisos de cierre.</span>;
  if (!hasRole("joven")) return null;
  return (
    <button className={following ? "btn-ghost" : "btn"} disabled={toggle.isPending} onClick={() => toggle.mutate()}>
      {following ? "✓ Siguiendo" : "🔔 Avísame antes del cierre"}
    </button>
  );
}
