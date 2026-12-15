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
- Client-only protected `_authenticated` layout.
- Firestore-backed `users/{uid}` profile read and update.
- Firestore-backed private workspace cleanup and Firebase Auth account deletion after recent password verification.
- Firestore rules with published/public read checks, owner-only private records, custom-claim role checks and a default-deny fallback.
- Firestore indexes for owner-scoped account queries and emulator configuration.

## Verification status

- Lint, unit tests and production build are available through `npm run check`.
- Firestore rules have not yet been exercised in the emulator against anonymous, owner, unrelated-user, reviewer, editor and administrator cases.
- Firebase rules have not been deployed from this repository.
- Cloud Storage remains unavailable in this implementation.

## Intentionally deferred

- Newsletter collection and email sending.
- Contact form submissions and issue reports.
- Saved items, application tracking and other workspace screens.
- Opportunity publishing, resource directories and reviewer workflows.
- Cloud Storage and private document uploads.
- Paid integrations and sponsored listings.
