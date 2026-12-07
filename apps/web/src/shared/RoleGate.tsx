import type { ReactNode } from "react";
import { Link, Navigate } from "@tanstack/react-router";
import type { Role } from "@chaski/contracts";
import { useSession } from "../features/auth/useSession";
import { SignInPrompt } from "./SignInPrompt";
import { Skeleton } from "./ui/Skeleton";

/** Cada pantalla personal pertenece a un tipo de cuenta: las demás no la ven. */
export function RoleGate({ role, signIn, other, children }: { role: Role; signIn: string; other: string; children: ReactNode }) {
  const { user, loading, hasRole, onlyStaff } = useSession();
  if (loading) return <Skeleton />;
  if (!user) return <SignInPrompt text={signIn} />;
  if (onlyStaff) return <Navigate to="/admin" replace />;
  if (!hasRole(role)) {
    return (
      <div className="card mx-auto max-w-md text-center">
        <p>{other}</p>
        <Link to="/inicio" className="btn mt-3">Ir a mi espacio</Link>
      </div>
    );
  }
  return <>{children}</>;
}
