# apito-mcp — AI Changelog

## 2026-11-02 — tenant subscription discount

- **Changed:** `update_tenant` writes `subscription_discount` when the argument is present.
- **Why:** Operators set the deal from MCP without a new plan row.
- **Affected:** `src/platform-tools.ts`, `src/platform-handlers.ts`, `src/graphql/tenants.ts`, open-core `mcp/operations.go`. Ask before `./command.sh save`.

## 2026-10-13 — retire the Worker tool server

- **Changed:** `src/worker.ts` now returns 410. Docs point remote clients at the engine URL.
- **Why:** The Worker must not stay a second tool implementation.
- **Affected:** `src/worker.ts`, `README.md`, `DEPLOYMENT.md`, `TESTING.md`, `.knowledge/ARCHITECTURE.md`. Typecheck was not run. Uncommitted.



## 2026-10-13 — remote MCP URL/OAuth plan

- **Changed:** Refined the plan to implement standards-based Streamable HTTP and the full MCP adapter inside the existing Go engine router, with clean Cloud/local/custom URLs, shared OAuth approval, SystemLog telemetry, and a Go stdio-to-HTTP bridge. The TypeScript runtime is temporary parity/rollback support. Remote OAuth uses a resource-bound MCP credential or broker rather than exposing a general-purpose `apt_` token.
- **Why:** Remote MCP clients should connect with only an Apito URL while the existing MCP tool handlers, stdio runtime, and `mcp_assistant` approval UX remain reusable.
- **Affected:** Planning only; `apito-mcp` runtime code was not changed in this pass. Cloud is `https://mcp.apito.io/mcp`; local Studio is `http://localhost:4055/mcp`. Ask before implementation or `./command.sh save`.

---
## 2026-10-13 — CLI setup docs

- **Changed:** README, `DEPLOYMENT.md`, and `TESTING.md` now describe `apito mcp connect`, `apito mcp config`, and `apito mcp serve`. Removed the `mcp-remote` token configs, the ts-node local setup, and the instruction to store an access token as a Worker secret.
- **Why:** The CLI installs and launches the stdio bundle. The old client snippets put `apt_` tokens in config files.
- **Affected:** `README.md`, `DEPLOYMENT.md`, `TESTING.md`, `.knowledge/README.md`, `.knowledge/ARCHITECTURE.md`. The console MCP page and token dialog in `apito-console-oss` match this setup. Uncommitted. Ask before `./command.sh save`.

---

## 2026-10-13 — stdio bundle

- **Changed:** `npm run build:stdio` writes `dist/server.mjs`. `.github/workflows/mcp-runtime.yml` publishes `apito-mcp-<version>.tar.gz` and `SHA256SUMS` on a tag. README local client examples launch `apito mcp serve`.
- **Why:** `apito-mcp` is not on npm, so the CLI needs a versioned archive instead of `npx apito-mcp`.
- **Affected:** `package.json`, `src/index.ts` direct-run check, the release workflow, `.knowledge/features/mcp-stdio-runtime.md`. Typecheck passed. `node dist/server.mjs` exits when no token is set. The workflow has not been run. Uncommitted. Ask before `./command.sh save`.

---

## 2026-10-11 — relation transition, tenant data, unique keys (v1.8.0)

- **Changed:** `preview_relation_transition` and `migrate_relation` stage a cardinality change. `add_relation` refuses to change storage on an existing edge. Data tools take `tenant_id`. `upsert_unique_key` and `delete_unique_key` stage composite keys.
- **Why:** Agents were upserting a new cardinality and leaving the old foreign key, and a confirmed tenant never reached `get_data`.
- **Affected:** `src/index.ts`, `src/graphql-client.ts`, `src/project-scope.ts`. Tag **v1.8.0**. Needs engine **v2.5.0** or newer. Toggle Cursor MCP after pull.

---

## 2026-10-10 — data tools expose tenant_id

- **Changed:** `get_data`, `upsert_data`, `delete_data`, and `duplicate_data` take `tenant_id`. Omitted calls use the confirmed sticky-lease tenant for that project, then process env.
- **Why:** The published `get_data` schema had no tenant field, so a confirmed SDC scope never became `X-Apito-Tenant-ID`.
- **Affected:** Shipped in **v1.8.0**.

---

## 2026-10-05 — stage composite unique keys

- **Changed:** Tools `upsert_unique_key` and `delete_unique_key`. `get_model_schema` passes through `unique_keys`. Guide says publish stays in Console.
- **Why:** Suchok can stage `UNIQUE (variant_id, warehouse_id)` without MCP writing live indexes or touching other projects.
- **Affected:** Shipped in **v1.8.0**.

---

## 2026-09-07 — update_model promote-only

- **Changed:** Tool/schema text no longer advertises demoting a
  common model.
- **Why:** Demotion is not implemented; operators followed MCP copy.
- **Affected:** `src/index.ts`. See `apito/.knowledge/features/common-models.md`.

---

## 2026-09-02 — upsert-prottoy-plans.ts

- **Changed:** Added `upsert-prottoy-plans.ts` (Suchok price ladder,
  lab_order quotas, `prottoy_*` Play SKUs). Default project `prottoy_cjiot`.
- **Why:** Repeatable parity with Suchok/Protiva/Rosna plan scripts.
- **Affected:** `apito/apito-mcp/scripts/upsert-prottoy-plans.ts`.
  Production already upserted via MCP. **Ask before commit.**

---

## 2026-08-11 — Rosna plan upsert + release-policy seed scripts

- **Changed:** Added `upsert-rosna-plans.ts`,
  `seed-rosna-app-release-policy.ts`, `set-rosna-demo-plan-tier.ts`.
- **Why:** Repeatable MCP/GraphQL ops for Rosna↔Protiva parity (plans +
  `app_release_policy` rows + demo tier cycling).
- **Affected:** `apito/apito-mcp/scripts/*`. **Ask before commit.**

---

## 2026-08-09 — v1.7.0 public GraphQL map/probe + inspect_access_token

- **Changed:** Added `get_public_graphql_model_map`, `probe_public_document`,
  sticky scope UX (TTL 1800), `inspect_access_token` (engine `/me`). Naming
  helpers aligned with js-admin-sdk nested snake keys. Docs + tests.
- **Why:** Agents needed public field map + live hydrate + apt_ cap/grant
  debug without Python/introspection scripts.
- **Affected:** `apito-naming.ts`, `public-graphql.ts`, `graphql-client.ts`,
  `project-scope.ts`, `index.ts`, open-core token controller/router/service,
  README/CHANGELOG, `ACCESS_TOKENS.md`, admin-sdk-consumers. Ask before commit.

---

## 2026-08-07 — v1.6.0 rename_model + system logs

- **Changed:** `rename_model` tool; `search_system_logs` /
  `summarize_system_logs`; `src/graphql/system-logs.ts`. Tag **v1.6.0**.
- **Why:** Model rename staging for agents; investigate Logs Tracker from MCP.
- **Affected:** platform-tools/handlers, index, project-scope, README.

## 2026-07-28/29 — update_field nested parent + GraphQL map plan

- **Changed:** `update_field` accepts `parent_field` / `field_sub_type` for
  nested metadata updates (e.g. import measurement dropdowns). Planned
  (not coded) v1.6: `get_public_graphql_model_map`, `probe_public_document`,
  scope sticky lease/TTL — plan `improve_apito_mcp_gaps_62f8ec7c`.
- **Why:** Nested updates without `parent_field` staged wrong root fields;
  agents need public GraphQL field map beyond system schema CRUD.
- **Affected:** `src/index.ts` (update_field). Plan only for map/probe.
  Ask before commit / implement plan.

---

## 2026-07-28 — rename_model tool

- **Changed:** Added `rename_model({ model_name, new_name, project_id, scope_lease })`
  staging via system `updateModel(type: rename)`. Docs: README, CHANGELOG,
  SCHEMA_MIGRATION_GUIDE.
- **Why:** Console-parity rename for MCP agents (Suchok product→category).
- **Affected:** `src/index.ts`, package docs. MCP never publishes — user
  Publishes in Console. Requires engine rename DDL (not drop+create).

---

## 2026-07-22 — v1.5.1 deep nested projectModelsInfo

- **Changed:** Nested `sub_field_info` depth 5 + structural validation fields in GraphQL client.
- **Why:** Parity with CLI sync so MCP schema tools see deep repeated/object trees.
- **Affected:** `src/graphql-client.ts`, package **1.5.1**. Tagged/pushed.

---

## 2026-07-21 — Explicit project scope

### Changed

- Added exact project/tenant allowlists and canonical project GraphQL header
- Added prepare/confirm/get scope tools with TTL-bound write leases
- Centralized read/write/destructive/secret metadata and tool schema decoration
- Isolated clients/schema context per scoped call; removed implicit project lookup
- Added Worker project forwarding/cache/CORS isolation and focused tests/docs
- Gap fix: Worker no longer mutates env scope config; tenant-only client options
  keep default project; Worker responses set `Vary` for project/tenant isolation

### Why

Multi-project `apt_` tokens need fail-closed routing and explicit write confirmation
without a mutable current-project lock that can leak across concurrent calls.

### Affected

`src/project-scope.ts`, `graphql-client.ts`, `index.ts`, `platform-handlers.ts`,
`worker.ts`, `test-project-scope.ts`, package scripts, README/CHANGELOG,
`.knowledge/`, `.memory/`

---

## 2026-07-18 — Logic functions lifecycle tools

### Changed

- Added `src/graphql/functions.ts`; moved function ops out of `integrations.ts`
- Expanded `list_functions` / `upsert_function` (source, capabilities, runtime)
- New tools: `test_function_draft`, `deploy_function`, `execute_function`,
  `list_function_revisions`, `list_function_deployments`, `rollback_function`
- REST helper on GraphQL client; `APITO_REST_ENDPOINT` override; secret masking
- Feature doc, README workflow, CHANGELOG; `npm run test:functions`

### Why

Parity with Console Logic workspace so agents can author/test/deploy/invoke
Deno functions without new engine GraphQL.

### Affected

`src/graphql/functions.ts`, `graphql-client.ts`, `platform-tools.ts`,
`platform-handlers.ts`, `test-functions.ts`, `.knowledge/features/`, README,
CHANGELOG

---

## 2026-07-11 — v1.4.0 monorepo + search parity

### Changed

- Registered in monorepo as submodule; knowledge/memory scaffold
- Added **`search_tenants`** (`searchTenants` + `q`)
- **`search_app_users`** accepts **`q`** (searchUsers parity)
- `get_data` / `list_data`: document `where` over `search`; warn when search used
- Fixed monorepo MCP paths (was legacy `Projects/apito/apito-mcp`)

### Why

- Agents used `get_data` search on tenant model → all 131 rows; catalog needs system GraphQL
- User/tenant count verification needs `search_app_users` with free-text filter

### Affected

- `src/graphql/tenants.ts`, `app-users.ts`, `platform-tools.ts`, `platform-handlers.ts`, `index.ts`
- `.cursor/mcp.json`, udbhabon app mcp configs, `.gitmodules`

---

Last Updated: 2026-07-21
