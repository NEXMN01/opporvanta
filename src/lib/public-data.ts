import {
  equalTo,
  get,
  limitToFirst,
  orderByChild,
  push,
  query,
  ref,
  serverTimestamp,
} from "firebase/database";
import { auth, db } from "@/integrations/firebase/client";
import { PUBLIC_OPPORTUNITIES_PATH, publicOpportunityPath, rtdbKey } from "@/lib/rtdb-paths";

export type PublicOpportunity = {
  id: string;
  title?: string;
  slug?: string;
  organizationName?: string;
  category?: string;
  country?: string;
  shortDescription?: string;
  description?: string;
  deadline?: string;
  openingDate?: string;
  workArrangement?: string;
  displayStatus?: string;
  verificationStatus?: string;
  latestVerificationId?: string;
  featured?: boolean;
  officialApplicationUrl?: string;
  sourceUrl?: string;
  eligibility?: unknown;
  benefits?: unknown;
  requirements?: unknown;
  educationRequirements?: unknown;
  experienceRequirements?: unknown;
  requiredDocuments?: unknown;
  compensation?: string;
  publishedAt?: string;
  lastVerifiedAt?: string;
  geographicCoverage?: unknown;
};

function toIso(v: unknown): string | undefined {
  if (!v) return undefined;
  if (typeof v === "string") return v;
  if (typeof v === "number" && Number.isFinite(v)) return new Date(v).toISOString();
  if (v instanceof Date) return v.toISOString();
  if (
    v &&
    typeof v === "object" &&
    "toDate" in v &&
    typeof (v as { toDate: () => Date }).toDate === "function"
  )
    return (v as { toDate: () => Date }).toDate().toISOString();
  return undefined;
}

function mapOpp(id: string, data: Record<string, unknown>): PublicOpportunity {
  const deadline = toIso(data["deadline"]);
  const now = new Date();
  let displayStatus = "Open";
  if (deadline) {
    const d = new Date(deadline);
    if (d < now) displayStatus = "Closed";
    else if (d.getTime() - now.getTime() < 7 * 24 * 3600 * 1000) displayStatus = "Closing Soon";
  }
  return {
    id,
    title: String(data["title"] || ""),
    slug: String(data["slug"] || ""),
    organizationName: String(data["organizationName"] || ""),
    category: String(data["category"] || ""),
    country: String(data["country"] || ""),
    shortDescription: String(data["shortDescription"] || ""),
    description: String(data["description"] || ""),
    deadline,
    openingDate: toIso(data["openingDate"]),
    workArrangement: String(data["workArrangement"] || "not_specified"),
    displayStatus,
    verificationStatus: String(data["verificationStatus"] || ""),
    latestVerificationId: String(data["latestVerificationId"] || ""),
    featured: Boolean(data["featured"]),
    officialApplicationUrl: String(data["officialApplicationUrl"] || ""),
    sourceUrl: String(data["sourceUrl"] || ""),
    eligibility: data["eligibility"],
    benefits: data["benefits"],
    requirements: data["requirements"],
    educationRequirements: data["educationRequirements"],
    experienceRequirements: data["experienceRequirements"],
    requiredDocuments: data["requiredDocuments"],
    compensation: String(data["compensation"] || ""),
    publishedAt: toIso(data["publishedAt"]),
    lastVerifiedAt: toIso(data["lastVerifiedAt"]),
    geographicCoverage: data["geographicCoverage"],
  };
}

function recordMap(value: unknown): Record<string, Record<string, unknown>> {
  if (!value || typeof value !== "object") return {};
  return value as Record<string, Record<string, unknown>>;
}

function isPublic(data: Record<string, unknown>): boolean {
  return data["publicationStatus"] === "published" && data["visibility"] === "public";
}

export async function fetchPublishedOpportunities(): Promise<PublicOpportunity[]> {
  if (!db) throw new Error("Firebase is not configured.");
  const snapshot = await get(ref(db, PUBLIC_OPPORTUNITIES_PATH));
  return Object.entries(recordMap(snapshot.val()))
    .filter(([, data]) => isPublic(data))
    .map(([id, data]) => mapOpp(id, data))
    .sort((a, b) =>
      String(b.publishedAt || b.openingDate || "").localeCompare(
        String(a.publishedAt || a.openingDate || ""),
      ),
    );
}

export async function fetchPublishedOpportunityBySlugOrId(
  idOrSlug: string,
): Promise<PublicOpportunity | null> {
  if (!db) throw new Error("Firebase is not configured.");
  let direct: Record<string, unknown> | null = null;
  try {
    const snapshot = await get(ref(db, publicOpportunityPath(rtdbKey(idOrSlug))));
    direct = snapshot.val() as Record<string, unknown> | null;
  } catch {
    direct = null;
  }
  if (direct && isPublic(direct)) return mapOpp(rtdbKey(idOrSlug), direct);
  const bySlug = await get(
    query(
      ref(db, PUBLIC_OPPORTUNITIES_PATH),
      orderByChild("slug"),
      equalTo(idOrSlug),
      limitToFirst(1),
    ),
  );
  const match = Object.entries(recordMap(bySlug.val())).find(([, data]) => isPublic(data));
  if (!match) return null;
  return mapOpp(match[0], match[1]);
}

export async function submitOpportunityReport(input: {
  opportunityId: string;
  reason: string;
  details: string;
  reporterId: string;
  email?: string;
}) {
  if (!db || !auth) throw new Error("Firebase is not configured.");
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error("Please sign in to report an issue.");
  if (currentUser.uid !== input.reporterId) throw new Error("Please sign in again.");
  const allowed = new Set([
    "fake",
    "payment",
    "impersonation",
    "broken_link",
    "expired",
    "incorrect",
    "misleading",
    "other",
  ]);
  if (!input.opportunityId) throw new Error("Opportunity is required.");
  if (!allowed.has(input.reason)) throw new Error("Select a reason.");
  if (input.details.trim().length < 10)
    throw new Error("Please provide details (at least 10 characters).");
  const key = `report_times_${input.reporterId}`;
  const now = Date.now();
  const times = (JSON.parse(localStorage.getItem(key) || "[]") as number[]).filter(
    (t) => now - t < 3600_000,
  );
  if (times.length >= 3)
    throw new Error("Too many reports submitted recently. Please try again later.");
  await push(ref(db, "opportunityReports"), {
    opportunityId: input.opportunityId,
    reason: input.reason,
    details: input.details.trim().slice(0, 2000),
    email: input.email || null,
    reporterId: input.reporterId,
    status: "open",
    createdAt: serverTimestamp(),
  });
  times.push(now);
  localStorage.setItem(key, JSON.stringify(times));
}
