# Admin dashboard plan (Phase 4)

## Important first
Your Phase 4 brief says Phases 1 to 3 are complete. Phase 3 (sign-in and roles) has **not** been built. Without sign-in, the dashboard can't tell who is an admin, so it can't be built safely. Real role testing also needs real accounts.

## What I will build
1. **Admin area at /admin.** It has a side menu that folds away on phones, a top bar showing who is signed in and their role, and a "you are here" trail. Only super admins, administrators, editors and reviewers can enter. Everyone else sees "Access denied". The menu shows only what each role may use, but the database rules make the real decision.
2. **Overview.** Real counts only: opportunities by status, pending reviews, open reports, recent activity and number of users. Clear empty states when there is nothing to show.
3. **Content management.** One shared pattern for lists, forms, detail views and delete confirmation. It is used for opportunities (draft → source → verify → preview → publish), categories, organizations, resources, learning platforms, courses, videos, roadmaps with stages, career guides, templates, articles and site settings. Lists have search, filters, sorting and pages. Empty optional fields show "Not specified".
4. **Users.** Search and filter by role. Role changes go through a protected database function: only super admins can grant administrator, and nobody can raise their own role. Suspending a user requires confirmation and is logged.
5. **Review queue.** Pending opportunities, organization submissions and reports. Reviewers record the source, date checked and notes, with their name added automatically. Expired listings are flagged.
6. **Audit log.** Read-only, for super admins, with filters and pages.
7. **Security and testing.** Uploads are checked against your limits. I'll add rules where gaps appear and test with real accounts for each role. PROGRESS.md gets the actual results.

## Needed from you
- Approval of this plan.
- Whether to build the sign-in part (Phase 3) first.
- After sign-in exists: your account email, so I can make you super admin.
