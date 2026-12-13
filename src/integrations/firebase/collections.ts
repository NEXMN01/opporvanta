/**
 * Canonical Firestore collection names.
 *
 * Keep these names aligned with docs/FIREBASE_ARCHITECTURE.md. Collections
 * containing roles, audit records, newsletter subscribers, reviews, or
 * verification evidence are trusted-server-only; a constant does not grant
 * client access (Firestore Rules remain authoritative).
 */
export const COLLECTIONS = {
  users: "users",
  userRoles: "userRoles",
  userPreferences: "userPreferences",
  organizations: "organizations",
  organizationMembers: "organizationMembers",
  organizationSubmissions: "organizationSubmissions",
  opportunities: "opportunities",
  opportunityCategories: "opportunityCategories",
  opportunitySources: "opportunitySources",
  opportunityVerifications: "opportunityVerifications",
  opportunityReports: "opportunityReports",
  resources: "resources",
  resourceCategories: "resourceCategories",
  learningPlatforms: "learningPlatforms",
  courses: "courses",
  educationalVideos: "educationalVideos",
  roadmaps: "roadmaps",
  roadmapStages: "roadmapStages",
  roadmapResources: "roadmapResources",
  careerArticles: "careerArticles",
  careerGuides: "careerGuides",
  careerTemplates: "careerTemplates",
  applications: "applications",
  applicationNotes: "applicationNotes",
  savedItems: "savedItems",
  notifications: "notifications",
  contentReviews: "contentReviews",
  auditLogs: "auditLogs",
  newsletterSubscribers: "newsletterSubscribers",
  siteSettings: "siteSettings",
  sponsoredListings: "sponsoredListings",
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
