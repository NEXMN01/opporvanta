# OPPORVANTA progress

## Foundation

Completed:

- Emerald Growth light theme with semantic color tokens, Manrope headings and Inter interface text.
- Original blue-and-gold logo preserved in the header and footer, plus a derived small favicon.
- Shared public layout, desktop dropdown navigation, mobile menu, footer and skip-to-content link.
- Homepage with photographic introduction, keyword search, opportunity categories, honest empty states, resource/learning/career introductions, preparation steps and newsletter availability notice.
- Reusable layout, public content, search and empty-list components; centralized page definitions and distinct page metadata.
- Public metadata, routing and signed-out public-access tests.

Completed pages include Home, Find Opportunities, Jobs, Scholarships, Internships, Fellowships, Grants, Other Opportunities, Official Resources, Learning & Digital Skills, Career Centre, About, Contact, Privacy Policy, Terms and Conditions, Disclaimer, Help & FAQ, Report an Issue, Submit an Opportunity, Sign In, Register, Forgot Password, Reset Password and My Dashboard.

## Firebase account phase

Current implementation:

- Firebase web client initialization with optional, failure-tolerant Analytics.
- Firebase Auth sign-up with email verification, sign-in, resend verification, password reset request and reset-code password update.
- Client-only protected _authenticated layout.
- Firestore-backed users/{uid} profile read and update.
- Firestore-backed private workspace cleanup and Firebase Auth account deletion after recent password verification.
- Firestore rules with published/public read checks, owner-only private records, custom-claim role checks and a default-deny fallback.
- Firestore indexes for owner-scoped account queries and emulator configuration.

## Phase 4 Part A — Admin dashboard (code built, needs live Firebase admin credentials to fully test)

Built:

- /admin protected layout (client UX guard + server-side enforcement): sidebar (collapsible mobile), top bar with signed-in email/role, breadcrumbs, sign-out.
- Role-based menu (UI only convenience). Real enforcement in server API handlers (src/routes/api/admin/.ts) verifying Firebase ID token + role claim, and Firestore rules.
- Overview: real Firestore counts (opportunity statuses, pending reviews, open reports, published-past-deadline, recent audit activity). Empty/zero states.
- Reusable CRUD framework (src/components/admin/crud-page.tsx): list/search/status filter/pagination/loading/error/empty, create/edit dialog, detail view, delete confirmation. Archive used for opportunities/organizations.
- CRUD applied to: opportunities, opportunity categories, resource categories, organizations, official resources, learning platforms, courses, educational videos, roadmaps, roadmap stages, career guides, career templates, career articles, site settings.
- Opportunity workflow fields included: status, visibility, source URL, official application URL, verification record ID required before publish (server-checked).
- User management (super_admin only): lists Firebase Auth users, role filter/search/pagination, server-side role changes; cannot change own role; only super_admin can assign admin/super_admin. No passwords/secrets shown.
- Review queue: pending_review opportunities, record verification (reviewer/date/source/notes/status) stored in opportunityVerifications and audit-logged; report resolution with recorded decision.
- Audit logs: super_admin read-only, filters (q/action/target type), pagination. Writes only from server (writeAuditLog).
- Server-only Firebase Admin SDK (src/server/firebase-admin.ts) uses env credentials (FIREBASE_SERVICE_ACCOUNT_JSON or FIREBASE_PROJECT_ID/CLIENT_EMAIL/PRIVATE_KEY), never VITE_*.
- Firestore rules updated to cover admin-managed collections used by this phase (categories, verifications server-only, roadmap stages/resources, career articles). Default deny remains.

Role/access matrix (intended/enforced server-side):

- super_admin: all admin areas, users/roles, audit logs, settings, publish/manage.
- administrator: admin areas except audit log read UI/endpoint and role assignment endpoint restricted to super_admin; can manage settings/orgs; cannot assign admin/super_admin.
- editor: content CRUD/review queue view as allowed; cannot publish as reviewer-only? (publish blocked for opportunity_reviewer; editor allowed), cannot manage users/settings/orgs.
- opportunity_reviewer: opportunities/review queue/verification/report resolution; cannot publish, cannot manage users/settings/orgs/delete (except where server allows).
- registered_user/anonymous: denied /admin (client redirect/denied screen) and all admin API calls return 401/403.

## Verification status

-

pm run lint passed (7 existing warnings in generated UI/hook files; 0 errors).
-

pm run test passed (3 files, 22 tests) — existing public/auth/routing tests.
-

pm run build passed (production build).

- NOT run (blocked): real Firebase emulator/role-matrix tests for admin API + Firestore rules, because no Firebase Admin service-account credentials were provided in the environment (only web client config was provided). Admin server endpoints require server credentials.
- NOT run: Firestore rules deployment.
- NOT run: signed-in role E2E against live Firebase (requires running app + configured admin claim for
  iyomahoromoise@gmail.com and server creds).

## Part B status

- Not started (waiting for Part A approval per instructions). Public API endpoints for published opportunities/insights/report submission were scaffolded in the admin API handler but public pages are not yet wired to real data.

## Intentionally deferred

- Newsletter collection and email sending.
- Contact form submissions.
- Saved items workspace UI beyond existing rules.
- Cloud Storage/private uploads.
- Paid integrations and sponsored listings.
- Firestore rules deployment and emulator rule-matrix proof.

## Phase 4 Part B - Public dashboard + public pages (code built)

Built:

- Public opportunity pages wired to real Firestore published records (publicationStatus=published, visibility=public) with rules enforcement: /opportunities, /jobs, /scholarships, /internships, /fellowships, /grants, /other-opportunities.
- Real search/filter/sort/pagination: keyword, country, category, work arrangement, sort (newest/deadline), URL q preserved, clear filters, loading/error/empty states.
- Opportunity detail /opportunities/$id: real fields with Not specified fallback, official application/source links, verification label (Verified only when recorded verification exists), disclaimer, report button, save/unsave for signed-in users.
- Reporting: signed-in report form on detail and /report-an-issue (reason list, validation, client rate-limit guard). Reports stored in opportunityReports (owner-create rule). Reporter cannot read other reports. No resolution claim until admin decision.
- Public dashboard /insights: real aggregate counts via server endpoint public-insights (open count, closing in 7 days, by-category counts, verified-review share, reports received/resolved, last update). No private user data exposed; zeros/empty states; chart text alternative.
- Home latest/featured read real published records (empty states when none).
- Save uses owner-only savedItems rules (signed-in only).

Verification (real): npm run lint PASS (0 errors, 7 existing warnings), npm run test PASS (3 files, 22 tests), npm run build PASS.

Not run/blockers: live Firebase E2E (no Admin service-account creds provided), Firestore emulator rules role-matrix, manual browser/mobile/keyboard checks, confirming /insights against live DB. Needs FIREBASE_SERVICE_ACCOUNT_JSON (or project/client_email/private_key) env and super_admin claim for niyomahoromoise@gmail.com for full live admin tests.
