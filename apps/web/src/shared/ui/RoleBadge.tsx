import type { Role } from "@chaski/contracts";
import { ROLE_INFO, sortRoles } from "../roles";

export function RoleBadges({ roles }: { roles: readonly Role[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {sortRoles(roles).map((r) => (
        <span key={r} className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${ROLE_INFO[r].badge}`}>{ROLE_INFO[r].label}</span>
      ))}
    </span>
  );
}
