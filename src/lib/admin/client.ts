import { auth } from "@/integrations/firebase/client";

export async function adminFetch<T>(name: string, data?: unknown): Promise<T> {
  const current = auth?.currentUser;
  if (!current) throw new Error("Please sign in again.");
  const token = await current.getIdToken();
  const res = await fetch(`/api/admin/${name}`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
    body: JSON.stringify({ data: data ?? {} }),
  });
  const payload = (await res.json().catch(() => null)) as {
    ok?: boolean;
    result?: T;
    error?: string;
  } | null;
  if (!res.ok || !payload?.ok)
    throw new Error(payload?.error || "The request could not be completed.");
  return payload.result as T;
}
