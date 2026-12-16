export type RtdbTimestamp = string | number;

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
  createdAt: RtdbTimestamp;
  updatedAt: RtdbTimestamp;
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
  openingDate?: RtdbTimestamp | null;
  deadline?: RtdbTimestamp | null;
  officialApplicationUrl: string;
  sourceUrl: string;
  publishedAt?: RtdbTimestamp | null;
  lastVerifiedAt?: RtdbTimestamp | null;
  verificationStatus: VerificationStatus;
  publicationStatus: PublicationStatus;
  visibility: "public" | "private";
  featured: boolean;
  createdBy: string;
  createdAt: RtdbTimestamp;
  updatedAt: RtdbTimestamp;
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
  lastVerifiedAt?: RtdbTimestamp | null;
  createdAt: RtdbTimestamp;
  updatedAt: RtdbTimestamp;
}

export interface SavedItemDocument {
  userId: string;
  itemType: "opportunity" | "resource" | "course" | "roadmap";
  itemId: string;
  createdAt: RtdbTimestamp;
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
  appliedOn?: RtdbTimestamp | null;
  personalDeadline?: RtdbTimestamp | null;
  privateNotes?: string;
  followUpAt?: RtdbTimestamp | null;
  createdAt: RtdbTimestamp;
  updatedAt: RtdbTimestamp;
}

export interface OrganizationDocument {
  name: string;
  website: string;
  country: string;
  description: string;
  verificationStatus: VerificationStatus;
  publicationStatus: PublicationStatus;
  createdAt: RtdbTimestamp;
  updatedAt: RtdbTimestamp;
}
