# OPPORVANTA Firebase Architecture

## Decision

Firebase replaces Supabase as the approved backend. The current application still contains Supabase Auth and server-function integrations; this document defines the target architecture and safe migration boundaries.

## Firebase services

| Service | Purpose | Status |
|---|---|---|
| Cloud Firestore | Main application database | Selected; security foundation being prepared |
| Firebase Authentication | Registration, sign-in, verification and password reset | Selected; not migrated yet |
| Firebase Analytics | Aggregate usage measurement | Selected; not wired yet |
| Cloud Storage | Private documents and approved media | Deferred pending pricing/plan confirmation |

Firebase project ID: `opporvanta`.

## Firestore collection plan

- `users/{uid}`: user profile fields only; role claims are not user-editable.
- `organizations/{organizationId}`: organization profile and verification state.
- `opportunities/{opportunityId}`: opportunity content, official source, eligibility, dates, review and publication status.
- `opportunityReports/{reportId}`: user reports for suspicious or inaccurate listings.
- `resources/{resourceId}`: official institution and resource directory entries.
- `learningPlatforms/{platformId}`: learning providers.
- `courses/{courseId}`: courses and enrollment details.
- `educationalVideos/{videoId}`: approved external video references.
- `roadmaps/{roadmapId}`: learning roadmaps and stages.
- `careerGuides/{guideId}` and `careerTemplates/{templateId}`: career guidance content.
- `savedItems/{savedItemId}`: a user's saved opportunities and resources.
- `applications/{applicationId}`: a user's private manual application tracker.
- `organizationSubmissions/{submissionId}`: organization-submitted content awaiting review.
- `notifications/{notificationId}`: private user notifications.
- `newsletterSubscribers/{subscriberId}`: consent and subscription state; writes must be mediated by trusted server code.
- `auditLogs/{auditLogId}`: server-generated security and administrative audit records.
- `siteSettings/{settingId}`: administrator-managed public settings.

Use document IDs, references, timestamps and denormalized display fields deliberately. Add indexes only for queries the application actually uses.

## Authorization model

- Public visitors may read only content explicitly marked `publicationStatus=published` and `visibility=public`.
- A signed-in user may read and change only their own profile and private workspace records.
- A user cannot assign their own role by editing a Firestore document.
- Administrative and editorial privileges must be granted using Firebase Admin SDK custom claims from a trusted environment.
- Client-side UI checks are not security controls. Firestore rules enforce direct client access.
- Newsletter writes, audit-log writes, role assignment and other privileged operations must use trusted server-side code.
- Unmatched collections default to deny.

## npm and local development

This repository uses npm as its package manager. Node.js 20.19.0 or newer is required by the current Vite toolchain.

- Install dependencies and create/update the npm lockfile: `npm install`
- Start the local development server: `npm run dev`
- Run lint, unit tests and production build: `npm run check`
- Run only unit tests: `npm test`
- Build for production: `npm run build`

Commit `package-lock.json` after the first successful `npm install`. Once it exists, use `npm ci` for clean, reproducible installs in CI and deployment environments. Do not use Bun commands for this project.

## Environment variables

Use local `.env.local` values based on `.env.example`. The Firebase web API key is a client identifier, not an admin credential; restrict it where supported and rely on Firebase Security Rules for data authorization. Never put service-account JSON or Admin SDK private keys in a Vite `VITE_*` variable.

## Migration safety

1. Keep the existing Supabase project and data untouched during the transition.
2. Inventory every Supabase Auth, database, storage and server-function dependency.
3. Define Firestore documents and validate security rules.
4. Implement Firebase Auth and profile creation in a separate step.
5. Plan existing account migration explicitly; do not assume password hashes can be imported directly.
6. Verify user ownership, admin claims, public reads, private data isolation and denied writes before switching production traffic.
7. Remove Supabase only after all dependent routes and server functions have been migrated and tested.

## Current limitations

Firebase rules and CLI configuration are a starting security boundary, not proof that rules have been deployed. Firestore must be created in the intended Firebase project and region, and the rules must be deployed and tested before the app relies on them. Cloud Storage is intentionally not enabled here.


## Source-schema migration inventory

The existing generated Supabase database type file, `src/integrations/supabase/types.ts`, declares 32 source tables and four enums. This inventory is the migration checklist; it prevents the initial Firebase sample interfaces from being mistaken for a complete schema migration.

| Supabase source table | Proposed Firestore destination | Migration notes |
|---|---|---|
| `profiles` | `users/{uid}` | Use Firebase Auth UID as document ID; migrate only profile fields, never trust client role fields. |
| `user_roles` | Firebase Auth custom claims + server-only `userRoles/{uid}` audit/source record | Never allow browser writes; assign claims only from trusted Admin SDK code. |
| `user_preferences` | `userPreferences/{uid}` | Owner-only document. |
| `opportunities` | `opportunities/{id}` | Preserve source URL, application URL, deadline, status, verification and publication metadata. |
| `opportunity_categories` | `opportunityCategories/{id}` | Public reference data; preserve stable IDs/slugs. |
| `opportunity_sources` | `opportunitySources/{id}` | Trusted source registry; editorial writes only. |
| `opportunity_verifications` | `opportunityVerifications/{id}` | Reviewer/server writes only; retain verifier, evidence and timestamps. |
| `opportunity_reports` | `opportunityReports/{id}` | Reporter-owned create; reviewer/admin-only read and resolution. |
| `organizations` | `organizations/{id}` | Preserve verification and publication states independently. |
| `organization_members` | `organizationMembers/{id}` | Private membership; membership changes require trusted authorization. |
| `organization_submissions` | `organizationSubmissions/{id}` | Organization-scoped submissions; validate organization membership server-side. |
| `resources` | `resources/{id}` | Official-resource directory; retain source and verification data. |
| `resource_categories` | `resourceCategories/{id}` | Public reference data. |
| `learning_platforms` | `learningPlatforms/{id}` | Published directory entries. |
| `courses` | `courses/{id}` | Preserve platform relationship as `platformId`. |
| `videos` | `educationalVideos/{id}` | Preserve external URL and publication metadata. |
| `roadmaps` | `roadmaps/{id}` | Published roadmap metadata. |
| `roadmap_stages` | `roadmapStages/{id}` | Preserve `roadmapId` and stage ordering. |
| `roadmap_resources` | `roadmapResources/{id}` | Preserve roadmap/resource references and ordering. |
| `career_articles` | `careerArticles/{id}` | Published article content; author reference becomes Firebase UID. |
| `career_guides` | `careerGuides/{id}` | Published guide content. |
| `career_templates` | `careerTemplates/{id}` | Metadata only until an approved storage migration exists. |
| `applications` | `applications/{id}` | Private owner workspace; preserve status, applied date and personal deadline. |
| `application_notes` | `applicationNotes/{id}` or `applications/{id}/notes/{noteId}` | Decide top-level vs subcollection after query/UI review; always enforce same owner as parent application. |
| `saved_opportunities` | `savedItems/{id}` | Normalize to `itemType=opportunity`; retain source row ID during migration. |
| `saved_resources` | `savedItems/{id}` | Normalize to `itemType=resource`; retain source row ID during migration. |
| `notifications` | `notifications/{id}` | User-private; server creates, owner may only mark read. |
| `content_reviews` | `contentReviews/{id}` | Reviewer/server-managed; retain content type, content ID, status and notes. |
| `audit_logs` | `auditLogs/{id}` | Append-only trusted server writes; never client writable. |
| `newsletter_subscribers` | `newsletterSubscribers/{id}` | Consent records; trusted server writes and controlled unsubscribe flow. |
| `site_settings` | `siteSettings/{id}` | Public allowlist for reads; privileged writes only. |
| `sponsored_listings` | `sponsoredListings/{id}` | Keep disabled until sponsorship policy and monetization phase are approved. |

### Enum conversion checklist

- `app_role`: map to a documented Firebase custom-claim role allowlist; never accept arbitrary role strings.
- `application_status`: map every existing enum value to the application tracker type before migration; do not silently coerce unknown values.
- `opportunity_status`: explicitly map every source state to the target publication/review/expiry model.
- `review_status`: preserve all states and reviewer decisions; do not infer verification from publication alone.

### Data migration invariants

1. Keep original Supabase UUIDs as Firestore document IDs where possible. Maintain an explicit old-ID-to-Firebase-UID mapping for user-owned records; never assume Supabase Auth UUID equals Firebase UID.
2. Export and count source rows before migration. Record per-table counts, rejected rows and a checksum/manifest; compare destination counts before any cutover.
3. Preserve timestamps, nullability, URL fields, status values and foreign-key relationships as explicit document fields.
4. Migrate users only after a verified identity-linking strategy is selected. Password hashes are not portable; users may need a secure password-reset/re-enrolment flow.
5. Do not delete or mutate Supabase rows, buckets, Auth users, secrets or project settings during the migration.
6. Reconcile private-document storage separately. Cloud Storage is not enabled in this plan until the owner confirms plan/pricing; do not copy file paths and imply the files exist in Firebase.
7. Do not deploy Firestore rules or switch production traffic until emulator tests cover anonymous, owner, unrelated user, organization member, reviewer, editor, administrator and super-admin cases.
8. Firestore query authorization is not a row filter: client queries must include predicates that prove every returned document satisfies the corresponding read rule.
