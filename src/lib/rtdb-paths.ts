export function rtdbKey(value: string): string {
  const forbidden = [".", "#", "$", "[", "]", "/"];
  if (
    !value ||
    value.length > 128 ||
    forbidden.some((character) => value.includes(character)) ||
    // eslint-disable-next-line no-control-regex -- Intentionally rejects control characters in Firebase paths.
    /[\u0000-\u001F\u007F]/.test(value)
  )
    throw new Error("Invalid identifier.");
  return value;
}

export const PUBLIC_OPPORTUNITIES_PATH = "public/opportunities";

export function publicOpportunityPath(id: string): string {
  return `${PUBLIC_OPPORTUNITIES_PATH}/${rtdbKey(id)}`;
}

export function userPath(uid: string): string {
  return `users/${rtdbKey(uid)}`;
}

export function userDataPath(uid: string): string {
  return `userData/${rtdbKey(uid)}`;
}

export function savedItemPath(uid: string, opportunityId: string): string {
  return `${userDataPath(uid)}/savedItems/opportunity/${rtdbKey(opportunityId)}`;
}
