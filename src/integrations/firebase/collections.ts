export const COLLECTIONS = {
  users: "users",
  organizations: "organizations",
  opportunities: "opportunities",
  opportunityReports: "opportunityReports",
  resources: "resources",
  learningPlatforms: "learningPlatforms",
  courses: "courses",
  educationalVideos: "educationalVideos",
  roadmaps: "roadmaps",
  careerGuides: "careerGuides",
  careerTemplates: "careerTemplates",
  savedItems: "savedItems",
  applications: "applications",
  organizationSubmissions: "organizationSubmissions",
  notifications: "notifications",
  newsletterSubscribers: "newsletterSubscribers",
  auditLogs: "auditLogs",
  siteSettings: "siteSettings",
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];
