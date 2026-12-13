# OPPORVANTA Firebase Architecture

## Decision

Firebase replaces firebase as the approved backend. The current application still contains firebase Auth and server-function integrations; this document defines the target architecture and safe migration boundaries.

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

1. Keep the existing firebase project and data untouched during the transition.
2. Inventory every firebase Auth, database, storage and server-function dependency.
3. Define Firestore documents and validate security rules.
4. Implement Firebase Auth and profile creation in a separate step.
5. Plan existing account migration explicitly; do not assume password hashes can be imported directly.
6. Verify user ownership, admin claims, public reads, private data isolation and denied writes before switching production traffic.
7. Remove firebase only after all dependent routes and server functions have been migrated and tested.

## Current limitations

Firebase rules and CLI configuration are a starting security boundary, not proof that rules have been deployed. Firestore must be created in the intended Firebase project and region, and the rules must be deployed and tested before the app relies on them. Cloud Storage is intentionally not enabled here.
