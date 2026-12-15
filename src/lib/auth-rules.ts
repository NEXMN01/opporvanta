// Browser-safe sign-in rules shared by forms and tests.
export const PASSWORD_MIN = 8;
export const ROLE_LABELS: Record<string, string> = {
  registered_user: "Registered user",
  organization: "Organization account",
  reviewer: "Opportunity reviewer",
  editor: "Editor",
  admin: "Administrator",
  super_admin: "Super admin",
};
export function validateEmail(email: string): string | null {
  const e = email.trim();
  if (!e) return "Enter your email address.";
  if (e.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))
    return "Enter a valid email address.";
  return null;
}
export function validatePassword(pw: string): string | null {
  if (pw.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (pw.length > 72) return "Use 72 characters or fewer.";
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw))
    return "Include at least one letter and one number.";
  return null;
}
export function validateName(name: string): string | null {
  const n = name.trim();
  if (!n) return "Enter your full name.";
  if (n.length > 120) return "Use 120 characters or fewer.";
  return null;
}
/** Only same-site paths are allowed as a return destination after sign-in. */
export function safeRedirect(value: unknown): string | undefined {
  return typeof value === "string" &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !/[\\]/.test(value) &&
    ![...value].some((char) => char.charCodeAt(0) <= 0x20)
    ? value
    : undefined;
}

export function authPageHead(title: string, description: string) {
  const fullTitle = `${title} | OPPORVANTA`;
  return {
    meta: [
      { title: fullTitle },
      { name: "description", content: description },
      { property: "og:title", content: fullTitle },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  };
}
