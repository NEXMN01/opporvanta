import { adminAuth } from "./firebase-admin";
import { adminDb } from "./rtdb-adapter";
import { canAccessAdmin, isAdminRole, type AdminRole } from "@/lib/admin/roles";

export type AdminActor = { uid: string; email: string; role: AdminRole };

export function getBearer(request: Request): string {
  const header = request.headers.get("authorization") || "";
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match?.[1]) throw new Error("Sign-in is required.");
  return match[1];
}

export async function requireAdminActor(request: Request): Promise<AdminActor> {
  const token = getBearer(request);
  const decoded = await adminAuth().verifyIdToken(token, true);
  const role = decoded["role"];
  if (!isAdminRole(role) || !canAccessAdmin(role)) {
    throw new Error("Access denied.");
  }
  const email = decoded.email || "";
  return { uid: decoded.uid, email, role };
}

export async function requireRole(request: Request, allowed: AdminRole[]): Promise<AdminActor> {
  const actor = await requireAdminActor(request);
  if (!allowed.includes(actor.role)) throw new Error("Access denied.");
  return actor;
}

export async function writeAuditLog(entry: {
  actor: AdminActor;
  action: string;
  targetType: string;
  targetId?: string;
  summary: string;
  before?: unknown;
  after?: unknown;
}) {
  const db = adminDb();
  await db.collection("auditLogs").add({
    actorUid: entry.actor.uid,
    actorEmail: entry.actor.email,
    actorRole: entry.actor.role,
    action: entry.action,
    targetType: entry.targetType,
    targetId: entry.targetId ?? null,
    summary: entry.summary,
    before: entry.before ?? null,
    after: entry.after ?? null,
    createdAt: new Date(),
  });
}

export function safeString(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function optionalString(value: unknown, max = 500): string | null {
  const s = safeString(value, max);
  return s ? s : null;
}
