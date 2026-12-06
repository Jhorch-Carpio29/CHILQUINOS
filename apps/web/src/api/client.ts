import type {
  ChatResponse,
  Opportunity,
  OpportunityInput,
  OpportunityQuery,
  SessionResponse,
  User,
} from "@chaski/contracts";

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/v1${path}`, {
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, data?.error?.code ?? "ERROR", data?.error?.message ?? "Algo salió mal");
  }
  return data as T;
}

const qs = (q: Record<string, unknown>) => {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(q)) if (v !== undefined && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
};

export const api = {
  session: () => request<SessionResponse>("/auth/session"),
  requestOtp: (email: string) => request<{ ok: true }>("/auth/request-otp", { method: "POST", body: JSON.stringify({ email }) }),
  verifyOtp: (email: string, code: string) =>
    request<{ user: User }>("/auth/verify-otp", { method: "POST", body: JSON.stringify({ email, code }) }),
  logout: () => request<{ ok: true }>("/auth/logout", { method: "POST" }),

  opportunities: (q: Partial<OpportunityQuery>) => request<{ items: Opportunity[]; total: number }>(`/opportunities${qs(q)}`),
  opportunity: (id: string) => request<Opportunity>(`/opportunities/${id}`),
  createOpportunity: (b: OpportunityInput) => request<Opportunity>("/admin/opportunities", { method: "POST", body: JSON.stringify(b) }),
  deleteOpportunity: (id: string) => request<void>(`/admin/opportunities/${id}`, { method: "DELETE" }),

  users: () => request<{ items: User[] }>("/admin/users"),
  setRoles: (id: string, roles: string[]) => request<{ ok: true }>(`/admin/users/${id}/roles`, { method: "PUT", body: JSON.stringify({ roles }) }),

  chat: (message: string) => request<ChatResponse>("/chat", { method: "POST", body: JSON.stringify({ message }) }),
};
