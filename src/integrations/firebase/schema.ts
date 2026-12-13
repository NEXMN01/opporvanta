import type { Timestamp } from "firebase/firestore";

export type PublicationStatus = "draft" | "pending_review" | "published" | "suspended" | "expired";
export type VerificationStatus = "verified" | "under_review" | "unverified" | "reported";
export type WorkArrangement = "remote" | "hybrid" | "on_site" | "not_specified";

export interface UserProfileDocument {
  fullName: string;
  country?: string;
  bio?: string;
  education?: string[];
  skills?: string[];
  interests?: string[];
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface OpportunityDocument {
  title: string;
  slug: string;
  organizationId?: string;
  organizationName: string;
  category: string;
  country?: string;
  geographicCoverage?: string[];
  workArrangement: WorkArrangement;
  shortDescription: string;
  description: string;
  responsibilities?: string[];
  eligibility?: string[];
  educationRequirements?: string[];
  experienceRequirements?: string[];
  requiredDocuments?: string[];
  benefits?: string[];
  compensation?: string;
  openingDate?: Timestamp | null;
  deadline?: Timestamp | null;
  officialApplicationUrl: string;
  sourceUrl: string;
  publishedAt?: Timestamp | null;
  lastVerifiedAt?: Timestamp | null;
  verificationStatus: VerificationStatus;
  publicationStatus: PublicationStatus;
  visibility: "public" | "private";
  featured: boolean;
  createdBy: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface ResourceDocument {
  name: string;
  slug: string;
  category: string;
  description: string;
  coverage?: string[];
  officialWebsite: string;
  careersUrl?: string;
  scholarshipsUrl?: string;
  verificationStatus: VerificationStatus;
  publicationStatus: PublicationStatus;
  visibility: "public" | "private";
  lastVerifiedAt?: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface SavedItemDocument {
  userId: string;
  itemType: "opportunity" | "resource" | "course" | "roadmap";
  itemId: string;
  createdAt: Timestamp;
}

export type ApplicationStatus =
  | "interested"
  | "preparing"
  | "ready_to_apply"
  | "submitted"
  | "under_review"
  | "interview"
  | "accepted"
  | "rejected"
  | "withdrawn";

export interface ApplicationDocument {
  userId: string;
  opportunityId?: string | null;
  title: string;
  organizationName?: string;
  status: ApplicationStatus;
  appliedOn?: Timestamp | null;
  personalDeadline?: Timestamp | null;
  privateNotes?: string;
  followUpAt?: Timestamp | null;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface OrganizationDocument {
  name: string;
  website: string;
  country: string;
  description: string;
  verificationStatus: VerificationStatus;
  publicationStatus: PublicationStatus;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
