# Phase 2 plan: database and backend

## What I checked
- No database is connected yet. Nothing exists, so there is nothing to duplicate.
- The project can use **Lovable Cloud**, the built-in database, file storage and sign-in service. It replaces a separate Supabase account: you have nothing to click and no keys to provide. Cloud has a free usage allowance, and costs only apply beyond it. Your current usage is zero.

## Tables (about 37, all from your list, with no extras)
- **People:** profiles (name, country, bio) and user_roles (kept separate so nobody can promote themselves).
- **Opportunities:** opportunities (every field you listed, optional fields left empty rather than guessed), categories, organizations, sources, verifications (reviewer, date checked, notes) and reports.
- **Resources and learning:** resources, resource categories, learning platforms, courses, videos, roadmaps, roadmap stages and roadmap resources.
- **Career:** guides, templates and articles.
- **Personal workspace:** saved opportunities, saved resources, applications, application notes, notifications and preferences. All of these are deleted with the account.
- **Organization portal:** organization members and submissions (always start as "pending review").
- **Administration:** content reviews, audit logs (insert only, never edited) and site settings.
- **Newsletter and sponsorship:** subscribers (one per email, case-insensitive) and sponsored listings.

## How they connect
```text
organization ─< opportunity >─ category
                  │
     sources, verifications, reports, saves, applications ─< notes
user ─ profile, roles, preferences, notifications, saves, applications
roadmap ─< stage ─< roadmap resource > resource / course / video
```

## Who can do what
| Role | Can do |
|---|---|
| Visitor | Read published content only (open, closing soon, closed, expired). Send a report or newsletter signup |
| Registered user | Everything above, plus their own profile, saves, applications, notes, notifications and preferences |
| Organization account | Manage its own organization and submissions. Cannot publish |
| Opportunity reviewer | Update verification and review status. Only role that can set "verified source", and only with a recorded review |
| Editor | Create and edit content and publish it |
| Administrator | Manage all content and users, except roles |
| Super admin | Manage roles and read audit logs |

New sign-ups automatically get a profile and the registered_user role.

## File storage (limits for you to approve)
- **Public images** (organization and resource logos, article images): JPG, PNG and WebP only, **2 MB** maximum. Only staff and the owning organization can upload.
- **Private documents** (CVs, certificates): PDF, DOCX, JPG and PNG, **5 MB** maximum. Each user can open only their own folder, and no public links are created.

## Validation and automation
- Checks enforced by the database: titles cannot be empty, length limits, links must start with https://, and a deadline cannot come before the opening date.
- **Expiry:** a free built-in daily scheduled job marks opportunities "expired" after their deadline. Pages will also treat any past deadline as expired immediately, so nothing looks open in the hours before the job runs.
- **Audit log:** role changes, publishing, verification and deletions are recorded automatically.
- Sensitive actions run inside the database. Any rule the database cannot enforce will go into a protected function inside the app.

## Starting data
Only reference data: the roles, opportunity categories (Jobs, Internships, Scholarships, Fellowships, Grants, Other), resource categories and a few default site settings. No fake opportunities, organizations or numbers.

## Testing and documentation
I will run real queries as each role you listed and report actual pass or fail results. I will also run the security check, then update PROGRESS.md and add a plain-language schema guide.

No sign-in screens, admin screens or data pages will be built. The design and logo stay unchanged.
