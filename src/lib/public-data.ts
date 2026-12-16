import {
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  where,
  orderBy,
  limit,
  addDoc,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "@/integrations/firebase/client";
import { COLLECTIONS } from "@/integrations/firebase/collections";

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

export async function fetchPublishedOpportunities(): Promise<PublicOpportunity[]> {
  if (!db) throw new Error("Firebase is not configured.");
  // Rules allow read only when publicationStatus==published && visibility==public.
  const q = query(
    collection(db, COLLECTIONS.opportunities),
    where("publicationStatus", "==", "published"),
    where("visibility", "==", "public"),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => mapOpp(d.id, d.data() as Record<string, unknown>))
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
  // try id
  const byId = await getDoc(doc(db, COLLECTIONS.opportunities, idOrSlug));
  if (byId.exists()) {
    const data = byId.data() as Record<string, unknown>;
    if (data["publicationStatus"] === "published" && data["visibility"] === "public")
      return mapOpp(byId.id, data);
  }
  const q = query(
    collection(db, COLLECTIONS.opportunities),
    where("slug", "==", idOrSlug),
    where("publicationStatus", "==", "published"),
    where("visibility", "==", "public"),
    limit(1),
  );
  const snap = await getDocs(q);
  const d = snap.docs[0];
  if (!d) return null;
  return mapOpp(d.id, d.data() as Record<string, unknown>);
}

export async function fetchVerification(verificationId: string) {
  if (!db) return null;
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.opportunityVerifications, verificationId));
    if (!snap.exists()) return null;
    const d = snap.data() as Record<string, unknown>;
    return {
      id: snap.id,
      status: String(d["status"] || ""),
      dateChecked: toIso(d["dateChecked"]),
      sourceOrganization: String(d["sourceOrganization"] || ""),
      originalUrl: String(d["originalUrl"] || ""),
      notes: String(d["notes"] || ""),
    };
  } catch {
    return null;
  } // rules may deny; treat as unavailable
}

export async function submitOpportunityReport(input: {
  opportunityId: string;
  reason: string;
  details: string;
  reporterId: string;
  email?: string;
}) {
  if (!db) throw new Error("Firebase is not configured.");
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
  // basic client-side throttle guard (server/rules still authoritative for auth)
  const key = `report_times_${input.reporterId}`;
  const now = Date.now();
  const times = (JSON.parse(localStorage.getItem(key) || "[]") as number[]).filter(
    (t) => now - t < 3600_000,
  );
  if (times.length >= 3)
    throw new Error("Too many reports submitted recently. Please try again later.");
  await addDoc(collection(db, COLLECTIONS.opportunityReports), {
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
