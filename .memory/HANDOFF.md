# apito-mcp — Handoff

## Subscription discount (2026-11-02)

- **Done:** Tool arg, handler, and `UPDATE_TENANT` variable `$subscription_discount: Float = null`. Search selects the offer fields.
- **Do not:** Treat `plan_tier` on `update_tenant` as a successful plan change. `./command.sh save` until asked.

## Worker retirement (2026-10-13)

Do not deploy `src/worker.ts` as a tool server. Engine `/mcp` owns remote tools. `pnpm typecheck` was not run because `node_modules` is not installed in this checkout.



## Remote MCP URL/OAuth plan (2026-10-13)

- **Done:** Chosen Streamable HTTP in the existing Go engine router and the Cloud/local/custom URL contract. The existing TypeScript handlers/runtime remain the temporary parity and rollback baseline.
- **Not done:** RFC 9728 protected-resource metadata, authorization-server discovery, PKCE authorization/code exchange, resource binding, and local `/mcp` routing.
- **Next:** After confirmation, add the Go MCP package/route, port the tool manifest and policy families with parity tests, and wire the shared approval/grant/mint flow, returning only a resource-bound MCP OAuth credential or brokered token.
- **Do not:** Put tokens in client config, duplicate MCP permission rules, or run `./command.sh save` until asked.

## CLI setup docs (2026-10-13)

- **Done:** README, deployment, and testing docs follow `apito mcp connect`. Console MCP page and the token dialog no longer show a pasted-token client config.
- **Next:** Push an `apito-mcp` tag when the CLI should download a real GitHub asset.
- **Do not:** Put tokens back into the recommended client config. `./command.sh save` until asked.

## Stdio bundle (2026-10-13)

- **Done:** esbuild `dist/server.mjs` and the tag release workflow. Direct run still refuses a missing `apt_` token.
- **Next:** Push a tag when the CLI should download a real GitHub asset. Do not tag only to refresh source; the asset is the point.
- **Do not:** Put tokens in the recommended client config. `./command.sh save` until asked.

## v1.8.0 (2026-10-11)

- Tagged and pushed: relation preview/stage, `tenant_id` on data tools, staged unique keys.
- Next: toggle **apito-production-db-mcp** and the local MCP so Cursor drops the old tool schemas.
- Do not: call publish from MCP. `./command.sh save` until asked.

## Branch

- `master` — tag **v1.8.0**. Prior v1.7.0 work is included in this tag.

## Done (this session)

- `scripts/upsert-rosna-plans.ts` — free/paid/paid_plus/ultra for
  `rosna_v2_jpn6o` (food_order quotas; employee RO on free)
- `scripts/seed-rosna-app-release-policy.ts` — android/ios/web seed helper
- `scripts/set-rosna-demo-plan-tier.ts` — cycle demo tenant `plan_tier`

## Next

1. User confirm → commit scripts with Rosna port (or alone)
2. Don’t publish schema from MCP (Console only)

## Do not touch

- Don’t publish schema from MCP
- Don’t accept pasted apt_/ak_ as inspect tool args

## Last Updated

2026-10-10
