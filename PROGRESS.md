# OPPORVANTA Progress

## Phase 1 — Foundation and branding

Completed; no later phase started.

### Created
- Emerald Growth light theme with semantic color tokens, Manrope headings and Inter interface text.
- Original supplied blue-and-gold logo preserved in header and footer, plus a derived small favicon.
- Shared public layout, desktop dropdown navigation, mobile menu, footer and skip-to-content link.
- Homepage: photographic introduction, keyword search, ten opportunity categories, honest latest/featured empty states, resource/learning/career introductions, five preparation steps, newsletter availability notice.
- Reusable layout, public content, search and empty-list components; centralized page definitions and distinct page metadata.

### Pages
Home, Find Opportunities, Jobs, Scholarships, Internships, Fellowships, Grants, Other Opportunities, Official Resources, Learning & Digital Skills, Career Centre, About, Contact, Privacy Policy, Terms and Conditions, Disclaimer, Help & FAQ, Report an Issue, Submit an Opportunity, Sign In, Register and My Dashboard.

Account, submission and reporting pages are explicit availability notices, not functioning services. Directory and content pages contain no fabricated records.

### Verified
- Existing routing test and 17 signed-out public-access cases passed (18 tests total).
- Browser: homepage search with “Rwanda scholarship” navigated to the results page and displayed the matching honest empty state.
- Browser: all 20 additional public pages loaded with an H1 and app-specific title.
- Desktop opportunity dropdown and FAQ expansion worked.
- Mobile menu navigation to Scholarships worked at 390px and 768px.
- Layouts checked at 1440px, 768px, 390px and 320px; no horizontal page overflow. Desktop/mobile screenshots visually reviewed.
- Logo and homepage photograph loaded successfully; browser reported no runtime errors.
- Search parameter typing error corrected by making the optional query genuinely optional; preview compilation reported build OK.

### Intentionally deferred / missing content
- Phase 2 database, content records, storage and security policies; Phase 3 authentication; all subsequent module functionality remains unbuilt.
- No newsletter collection or email sending, contact submissions, reports, saved items, applications or downloads.
- Owner-confirmed contact details and social URLs have not been supplied, so no invented links appear.
- Search transports keywords to an honest empty results page; real database search and filters are Phase 5.
- Deployment, canonical domain, sitemap and final SEO/security work are Phase 13. Leaf-page metadata is already present.
- No paid integrations enabled and no data collected through simulated forms.

### Next
Phase 2 — Database and backend, only after the owner explicitly requests it. Stop here.
## Phase 2 — Database and backend

Completed on the owner's own Supabase project (Lovable Cloud not used).

### Created
- About 37 tables: profiles, separate user_roles, opportunities domain, resources and learning, career, personal workspace (deleted with the account), organization portal, content reviews, append-only audit log, site settings, newsletter and sponsored listings.
- Row-level security on every table; role checks run through protected database functions. New sign-ups get a profile and the registered_user role.
- Only reviewers can mark a verified source, and only after an approved verification is recorded.
- Audit log for role changes, publishing/status changes, verifications and deletions; readable by super admins only.
- Daily job at 00:05 UTC marks past-deadline opportunities as expired.
- Storage: `public-images` (JPG/PNG/WebP, 2 MB; anyone can view) and `private-documents` (PDF/DOCX, 5 MB; owner-only folders). The workspace blocks public buckets, so images are served through read policies rather than public links.
- Reference data only: 6 opportunity categories, 5 resource categories, 4 site settings.

### Verified
- As a signed-out visitor: categories and public settings readable; opportunities, roles and audit log return nothing; creating opportunities is refused; a report cannot be self-approved; invalid newsletter emails are rejected.
- Signed-in role tests wait for Phase 3 sign-in (no user accounts exist yet).

### Next
Phase 3 — Authentication, only after the owner explicitly requests it.

### Phase 2 test run — 2026-12-09 (before Phase 3)
Run directly against the database as the visitor and signed-in roles; every test change was rolled back. The database has no user accounts and no content rows.

Passed (ran):
- Visitor: a test draft opportunity was invisible; profiles, roles, applications, audit log, newsletter list, private settings and stored files all returned nothing.
- Visitor cannot create opportunities (refused).
- Signed-in user cannot give themselves a role (refused by access rule).
- Signed-in user A cannot create an application under user B's id (refused).
- User A cannot upload into user B's private document folder (refused).
- Normal signed-in user cannot create opportunities (refused).
- Invalid data rejected: bad newsletter email, blank title, non-https link, deadline before opening date.

Not run (need real accounts and data, Phase 3):
- User A reading user B's existing rows, and opening another user's existing private file. With no rows these could only return empty, which proves nothing.

Supabase security linter: 0 errors, 7 warnings — rls_auto_enable() callable by visitors and signed-in users; has_role, is_admin, is_staff, is_reviewer, is_org_member callable by signed-in users (expected: they only return yes/no about roles). Plus 19 performance notes about overlapping read rules. Separately still open: leaked password protection is off (Supabase Authentication setting).


## Owner-approved backend change — 2026-12-13

The owner explicitly changed the target backend from Supabase to Firebase. The Supabase Phase 2 work recorded above is historical implementation, not the approved target architecture going forward.

### Current migration status
- Target Firebase project: opporvanta.
- Target services: Cloud Firestore, Firebase Authentication and Firebase Analytics.
- Cloud Storage remains deferred until current plan/pricing requirements are confirmed.
- The existing Supabase project, schema, users and storage must remain untouched until migration is validated.
- Last recorded database test run (2026-12-09) reported no user accounts and no content rows. This has not been rechecked on 2026-12-13.
- Supabase is still used by the current app: auth provider, sign-in, registration, authenticated route guard, account server functions, profile/role reads, account deletion and private-document cleanup.
- Account deletion currently relies on Supabase Admin SDK and Supabase Storage; it must not be left partially migrated.
- Do not remove Supabase packages or files until all references are replaced and the new Firebase implementation is tested.

### Firebase migration work in this branch
- Firebase security rules and CLI configuration are being added as a deny-by-default foundation.
- The Firebase client SDK is listed in package.json. The project has switched to npm; package-lock.json still needs to be generated and committed.
- Firebase Auth and Firestore are not yet connected to the app.
- No Firebase rules have been deployed to the live project.
- Build, lint, unit, emulator and browser tests have not been run for this migration.

### Safe next steps
1. Complete Firestore schema and security rules, then test with the Firebase Emulator Suite.
2. Generate and commit package-lock.json with npm install; use npm ci for reproducible clean installs after the lockfile exists.
3. Implement Firebase client initialization and typed Firestore repositories.
4. Migrate Auth and account functions in a dedicated step, including secure account deletion.
5. Verify permissions and data isolation before switching the production app.
6. Retire Supabase only after the Firebase replacement is complete and the owner approves final cutover.

### Firebase foundation committed to the working branch
- Added docs/FIREBASE_ARCHITECTURE.md with collection plan, authorization model and safe migration boundaries.
- Added firestore.rules with explicit public-read rules, user-owned private data rules, custom-claim role checks and a default-deny fallback.
- Added firebase.json to point Firebase CLI at the Firestore rules file.
- Added .env.example with the user's Firebase project ID and placeholders for web configuration values.
- Added src/integrations/firebase/client.ts with browser-only Auth/Firestore initialization and optional Analytics support.
- Added initial Firestore document types and centralized collection names.
- Added the Firebase Web SDK to package.json.
- Switched project scripts/documentation to npm, added a combined npm run check command, and hardened optional Analytics initialization so analytics support failures do not block app startup.
- The repository now declares npm as its package manager workflow, requires Node.js 20.19.0+, and provides npm run check for lint, tests and production build. package-lock.json is not yet present; run npm install once and commit the generated lockfile before relying on npm ci.
- Firestore rules have not been deployed or emulator-tested. They are a draft security baseline and must be tested before production use.
- Existing Supabase auth, account functions, database and storage remain in place; no existing backend data or services were deleted.


## Firebase Phase 2 — source schema inventory (2026-12-13)

- Inspected the repository's generated Supabase database types and identified 32 source tables plus four enums.
- Added a 32-table source-to-Firestore migration inventory to `docs/FIREBASE_ARCHITECTURE.md`, including role handling, relationships, sensitive collections and storage caveats.
- Added explicit data migration invariants: preserve source IDs, map user identities rather than assuming UID equality, compare row counts, preserve statuses/timestamps, and retain Supabase until verified cutover.
- This is a schema-planning milestone only. It does not migrate data, replace Supabase Auth, deploy Firestore rules or validate Firebase security.
- Remaining blockers: npm lockfile generation and `npm run check`; Firestore Emulator Suite coverage; final collection/query design; Firebase Auth migration; secure account deletion and storage strategy.

- Expanded `src/integrations/firebase/collections.ts` to include the full proposed 32-table collection inventory (with the two saved-item source tables normalized into `savedItems`); documented that collection constants do not grant access and trusted collections remain server-only.
