# apito-mcp — Current

## Now — update_tenant discount (2026-11-02)

`update_tenant` accepts `subscription_discount`. The GraphQL variable defaults to null, so an omitted value does not zero the column. `plan_tier` on this tool is still rejected by the engine. Uncommitted. Ask before `./command.sh save`.

## Now — Worker tools are retired (2026-10-13)

`src/worker.ts` returns 410 for every path and points clients at the engine `/mcp` URL. This package remains the Node stdio runtime until HTTP is the default. README, DEPLOYMENT, and TESTING describe that split. The Go catalog is tested against tool names in this tree. Not committed.

## Now — remote MCP URL/OAuth plan (2026-10-13)

The planned remote transport is standards-based Streamable HTTP in the existing Go engine router at Cloud `https://mcp.apito.io/mcp`, local Studio `http://localhost:4055/mcp`, or an Apito-compatible custom host. The TypeScript Worker/runtime is a temporary parity and rollback path; the final CLI path is a Go stdio-to-HTTP bridge. The Go handler must expose protected-resource and authorization-server discovery and validate the bearer token's resource/audience.

OAuth approval will reuse the Console `mcp_assistant` token form, grant validation, and mint service, but remote clients must receive a resource-bound MCP OAuth credential or brokered token—not a general-purpose `apt_` operator token. No Go transport, OAuth, or tool-port implementation was started in this planning pass. Not committed.

## Now — CLI setup docs (2026-10-13)

User docs tell people to run `apito mcp connect`, then `apito mcp config`, then `apito mcp serve`. The old `mcp-remote` token snippets are gone. Not committed.

## Now — stdio bundle (2026-10-13)

`npm run build:stdio` writes `dist/server.mjs`. Tag workflow `.github/workflows/mcp-runtime.yml` publishes that file as `apito-mcp-<version>.tar.gz` with `SHA256SUMS`. The CLI caches it under `~/.apito/mcp` and `apito mcp serve` runs it with Node.js. No release asset exists until that workflow runs. Not committed.

## Now — v1.8.0 (2026-10-11)

`preview_relation_transition` is read-only. `migrate_relation` stages with the current `plan_hash` and acknowledgement and does not publish. `add_relation` rejects a storage-changing edit of an existing edge. Data tools take `tenant_id`. Unique keys stage only. Tag **v1.8.0**. Needs engine **v2.5.0** or newer. Toggle Cursor MCP after pull.

## Next

- Restart Cursor MCP after pull if tool schema changed.
- `update_model` copy stays promote-only (2026-09-07).

## Last Updated

2026-10-13
