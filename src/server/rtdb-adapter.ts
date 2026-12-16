import {
  equalTo,
  get,
  limitToFirst,
  limitToLast,
  orderByChild,
  push,
  query,
  ref,
  remove,
  set,
  type Database,
  type DataSnapshot,
  type Query,
  type Reference,
} from "firebase-admin/database";
import { adminRtdb } from "./firebase-admin";
import { rtdbKey } from "@/lib/rtdb-paths";

export type AdminDocumentSnapshot = {
  id: string;
  exists: boolean;
  data: () => Record<string, unknown> | undefined;
};

export type AdminQuerySnapshot = {
  docs: AdminDocumentSnapshot[];
  size: number;
  empty: boolean;
};

const DATE_KEYS = new Set([
  "createdAt",
  "updatedAt",
  "deadline",
  "openingDate",
  "publishedAt",
  "lastVerifiedAt",
  "dateChecked",
  "archivedAt",
  "resolvedAt",
  "appliedOn",
  "personalDeadline",
  "followUpAt",
  "lastUpdate",
]);

function serialize(value: unknown): unknown {
  if (value === undefined || value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (["string", "number", "boolean"].includes(typeof value)) return value;
  if (Array.isArray(value)) return value.map((item) => serialize(item));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      if (item !== undefined) out[key] = serialize(item);
    }
    return out;
  }
  return null;
}

function normalize(value: unknown, key?: string): unknown {
  if (typeof value === "number" && key && DATE_KEYS.has(key) && Number.isFinite(value))
    return new Date(value).toISOString();
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map((item) => normalize(item, key));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [childKey, childValue] of Object.entries(value))
      out[childKey] = normalize(childValue, childKey);
    return out;
  }
  return value;
}

function normalizeRecord(value: unknown): Record<string, unknown> {
  const normalized = normalize(value);
  if (!normalized || typeof normalized !== "object" || Array.isArray(normalized)) return {};
  return normalized as Record<string, unknown>;
}

function documentSnapshot(id: string, snapshot: DataSnapshot): AdminDocumentSnapshot {
  const value = snapshot.val();
  return {
    id,
    exists: value !== null && value !== undefined,
    data: () => (value === null || value === undefined ? undefined : normalizeRecord(value)),
  };
}

function querySnapshot(snapshot: DataSnapshot): AdminQuerySnapshot {
  const value = snapshot.val();
  if (!value || typeof value !== "object") return { docs: [], size: 0, empty: true };
  const docs = Object.entries(value as Record<string, unknown>)
    .filter(([, item]) => item !== null && item !== undefined)
    .map(([id, item]) =>
      documentSnapshot(id, { val: () => item } as unknown as DataSnapshot),
    );
  return { docs, size: docs.length, empty: docs.length === 0 };
}

class AdminDocumentRef {
  constructor(
    private readonly database: Database,
    private readonly path: string,
  ) {}

  private get ref(): Reference {
    return ref(this.database, this.path);
  }

  async get(): Promise<AdminDocumentSnapshot> {
    return documentSnapshot(this.path.split("/").pop() || "", await get(this.ref));
  }

  async set(value: unknown, options?: { merge?: boolean }) {
    if (options?.merge) {
      const existing = (await get(this.ref)).val();
      const base =
        existing && typeof existing === "object" && !Array.isArray(existing)
          ? (existing as Record<string, unknown>)
          : {};
      await set(this.ref, serialize({ ...base, ...(value as Record<string, unknown>) }));
      return;
    }
    await set(this.ref, serialize(value));
  }

  async delete() {
    await remove(this.ref);
  }
}

class AdminQueryRef {
  private source: Reference | Query;
  private descending = false;
  private limitCount?: number;

  constructor(database: Database, path: string) {
    this.source = ref(database, path);
  }

  where(field: string, operator: string, value: unknown) {
    if (operator !== "==") throw new Error("Unsupported query operator.");
    this.source = query(this.source, orderByChild(field), equalTo(serialize(value)));
    return this;
  }

  orderBy(field: string, direction: "asc" | "desc" = "asc") {
    this.descending = direction === "desc";
    this.source = query(this.source, orderByChild(field));
    return this;
  }

  limit(count: number) {
    this.limitCount = count;
    return this;
  }

  async get(): Promise<AdminQuerySnapshot> {
    let source: Reference | Query = this.source;
    if (this.limitCount) {
      source = query(
        source,
        this.descending ? limitToLast(this.limitCount) : limitToFirst(this.limitCount),
      );
    }
    const snapshot = await get(source);
    const result = querySnapshot(snapshot);
    return this.descending ? { ...result, docs: [...result.docs].reverse() } : result;
  }
}

export class AdminCollectionRef {
  constructor(
    private readonly database: Database,
    private readonly path: string,
  ) {}

  doc(id: string) {
    return new AdminDocumentRef(this.database, `${this.path}/${rtdbKey(id)}`);
  }

  async add(value: unknown) {
    const itemRef = push(ref(this.database, this.path));
    await set(itemRef, serialize(value));
    return { id: itemRef.key || "" };
  }

  get() {
    return new AdminQueryRef(this.database, this.path).get();
  }

  limit(count: number) {
    return new AdminQueryRef(this.database, this.path).limit(count);
  }

  where(field: string, operator: string, value: unknown) {
    return new AdminQueryRef(this.database, this.path).where(field, operator, value);
  }

  orderBy(field: string, direction: "asc" | "desc" = "asc") {
    return new AdminQueryRef(this.database, this.path).orderBy(field, direction);
  }
}

export function adminDb() {
  return {
    collection: (name: string) => new AdminCollectionRef(adminRtdb(), name),
  };
}
