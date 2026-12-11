<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project architecture
- Keep public page definitions in a shared browser-safe module and distinct TanStack route files per page; this gives each page its own metadata without duplicate layouts.
- Mount the public shell once around the root Outlet; modules can evolve independently in later phases.
- Phase 1 contains no records, persistence, simulated submissions or authentication; availability notices prevent unfinished services from being mistaken for working ones.
- Use TanStack server functions rather than Edge Functions for future app-internal backend logic, matching the supported runtime.
- Backend is the owner's external Supabase project, never Lovable Cloud; the owner chose free-tier Supabase.
- Role checks in policies go through security-definer helpers (has_role, is_staff, is_admin, is_reviewer, is_org_member); roles live only in user_roles to prevent self-promotion.
- Storage buckets are private with no anonymous read policy; public pages must show images through short-lived signed links created on the server, and documents live under a folder named after the owner's user id.

- Protected account pages live under the client-only _authenticated layout; every private server function validates the bearer independently to prevent UI-only authorization.
- The root AuthProvider owns the sole auth event listener, including recovery state; sign-out cancels queries and clears the account cache before removing the session.
- Account deletion requires the caller’s current password, removes private documents in bounded batches, and deletes only the validated caller; foreign-key cascades remove personal workspace data.
