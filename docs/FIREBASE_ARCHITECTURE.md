# OPPORVANTA Firebase architecture

## Decision

Firebase is the sole backend. Firebase Authentication handles account identity and Cloud Firestore handles application data. Analytics is optional and must never prevent app startup. Cloud Storage remains deferred until plan and pricing requirements are confirmed.

## Services

| Service                 | Purpose                                                | Status                         |
| ----------------------- | ------------------------------------------------------ | ------------------------------ |
| Cloud Firestore         | Main application database                              | Configured                     |
| Firebase Authentication | Registration, sign-in, verification and password reset | Configured                     |
| Firebase Analytics      | Aggregate usage measurement                            | Optional client initialization |
| Cloud Storage           | Private documents and approved media                   | Deferred                       |

Firebase project ID: `opporvanta`.

## Firestore collections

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

## Local development

This repository uses npm. Node.js 20.19.0 or newer is required.

- `npm install`
- `npm run dev`
- `npm test`
- `npm run check`

Use local `.env.local` values based on `.env.example`. The Firebase web API key is a client identifier, not an admin credential; restrict it where supported and rely on Firebase Security Rules for data authorization. Never put service-account JSON or Admin SDK private keys in a Vite `VITE_*` variable.

## Current limitations

Firestore rules and CLI configuration are a starting security boundary, not proof that rules have been deployed. The rules must be tested with the emulator for anonymous, owner, unrelated user, organization member, reviewer, editor, administrator and super-admin cases before production reliance. Cloud Storage is intentionally not enabled here.
