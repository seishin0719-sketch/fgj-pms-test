import type { BootstrapPayload, Session } from "./types";

export async function fetchBootstrap(session: Session): Promise<BootstrapPayload> {
  const q = new URLSearchParams({ role: session.role });
  if (session.partnerId) q.set("partnerId", session.partnerId);
  if (session.shareholderId) q.set("shareholderId", session.shareholderId);
  if (session.tenantId) q.set("tenantId", session.tenantId);
  const res = await fetch(`/api/bootstrap?${q.toString()}`, { cache: "no-store" });
  if (!res.ok) throw new Error("無法載入資料");
  return res.json();
}

export async function mutate(action: string, payload: Record<string, unknown> = {}) {
  const res = await fetch("/api/mutate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload }),
  });
  const data = await res.json();
  if (!res.ok || data.ok === false) {
    const err = new Error(data.error || "操作失敗") as Error & { warning?: boolean; cap?: number };
    err.warning = data.warning;
    err.cap = data.cap;
    throw err;
  }
  return data;
}

export async function loginCode(kind: "owner" | "tenant", code: string) {
  const res = await fetch("/api/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind, code }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "登入失敗");
  return data;
}
