<!-- :BEGIN -->
> [!IMPORTANT]
> This project is connected to [](https://.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on 's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to  and show up in
> the editor, so keep the branch in a working state.

## What  manages

Rules outside this block are the project's own. Change the pieces below in
, not by hand. With the [ MCP](https://mcp..dev)
connected, `send_message` asks  to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `firebase/migrations/` or `drizzle/`.
  Ask  to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on 's gateway, and keep
  `_API_KEY` out of browser code.
- **Connectors.**  provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `_API_KEY`. When  does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.**  manages them. Do not put secret values in the repo.
<!-- :END -->
