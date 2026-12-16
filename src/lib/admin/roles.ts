export const ADMIN_ROLES = [
  "super_admin",
  "administrator",
  "editor",
  "opportunity_reviewer",
] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

export function isAdminRole(role: unknown): role is AdminRole {
  return typeof role === "string" && (ADMIN_ROLES as readonly string[]).includes(role);
}

export function canAccessAdmin(role: unknown): boolean {
  return isAdminRole(role);
}

export function canManageContent(role: unknown): boolean {
  return (
    role === "super_admin" ||
    role === "administrator" ||
    role === "editor" ||
    role === "opportunity_reviewer"
  );
}

export function canPublish(role: unknown): boolean {
  return role === "super_admin" || role === "administrator" || role === "editor";
}

export function canReview(role: unknown): boolean {
  return role === "super_admin" || role === "administrator" || role === "opportunity_reviewer";
}

export function canManageUsers(role: unknown): boolean {
  return role === "super_admin" || role === "administrator";
}

export function canManageSettings(role: unknown): boolean {
  return role === "super_admin" || role === "administrator";
}

export function canReadAudit(role: unknown): boolean {
  return role === "super_admin";
}

export function canAssignRole(actor: AdminRole, target: AdminRole): boolean {
  if (actor === "super_admin") return true;
  if (actor === "administrator") return target !== "super_admin" && target !== "administrator";
  return false;
}

export function roleLabel(role: string): string {
  const labels: Record<string, string> = {
    super_admin: "Super admin",
    administrator: "Administrator",
    editor: "Editor",
    opportunity_reviewer: "Opportunity reviewer",
    registered_user: "Registered user",
    organization: "Organization account",
  };
  return labels[role] ?? role;
}
