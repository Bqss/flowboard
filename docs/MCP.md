# ActJom MCP

ActJom has a remote MCP server at `<APP_URL>/mcp` (production: `https://actjom.co/mcp`). People connect ChatGPT, Claude or another MCP client with that address, sign in, and then do from there what they do in the app.

## For users

1. Open **Settings → Connect AI** in ActJom. It shows the address and the steps for Claude and ChatGPT.
2. Add the address in the AI app, sign in to ActJom and choose **Allow**.
3. The same page lists the connected apps. **Disconnect** ends the access at once, and so does changing your password.

Claude Code: `claude mcp add --transport http actjom https://actjom.co/mcp`, then `/mcp` to sign in.

## What it covers

| Area | Tools for |
|---|---|
| Workspaces | profile, workspaces, members and roles, groups, invites, notifications |
| Task boards | boards, columns, labels, tasks, comments, links and files |
| Workflows | workflows, stages, checklists and their WhatsApp messages, customer cards, import, statistics |
| Team chat | direct, group, board and workflow chats, messages, files, reactions, pins, buzz |
| Integrations (owner) | WhatsApp connections and message log, test message, Google Sheets set-up and sync |

Left in the app on purpose: connecting a new WhatsApp account (needs a secret key), connecting a Google account (browser sign-in), API keys, billing, password, push notifications and platform administration.

## Permissions

- Every tool calls the app's own API in process as the signed-in person (`app/services/request-actor.ts`), so roles, membership and validation are exactly those of the app.
- `app/services/mcp/run-tool.ts` also refuses people who are not in the workspace. Tools add a check where an endpoint does not look at the workspace itself.
- Scopes: `read` shows only the reading tools, `write` shows all.
- Annotations come from the `effect` of a tool. `read` is read-only. `delete` and `whatsapp` are marked destructive, so clients ask the person first. `whatsapp` covers every tool that can message a customer, also indirectly: entering a stage queues that stage's messages.

## Sign-in

OAuth 2.1 with discovery (RFC 9728, RFC 8414), dynamic registration (RFC 7591), PKCE S256 and revocation (RFC 7009). The consent page is `/oauth/authorize`. Access tokens live one hour. Refresh tokens live 60 days and rotate; an old one that comes back after a minute ends the connection. Only hashes are stored.

Tables: `mcp_oauth_clients`, `mcp_oauth_codes`, `mcp_oauth_grants`.

## API keys

Workspace keys (`fbm_…`, **Settings → Integrations**) work on the same address as `Authorization: Bearer fbm_…`. They keep their ten workflow tools and their workflow scope, for chatbots and scripts without a person behind them.

## Add a tool

Add a definition to the file of its area in `app/services/mcp/tools/`. Most tools are one line of `call: 'METHOD /path/:param'`; arguments fill the path, then `query`, and the rest is the JSON body. Choose the `effect` carefully and name user id arguments in `people`. `test/mcp/tools.test.ts` checks every definition against the API routes.

## Tests

- `bun test test/mcp/oauth-rules.test.ts test/mcp/tools.test.ts` checks the sign-in rules and every tool against the API.
- `TEST_DATABASE_URL=postgres://… bun test test/mcp/flow.test.ts` runs the whole sign-in, every tool and the permission checks on an empty Postgres database, which it migrates itself. Never point it at real data.
