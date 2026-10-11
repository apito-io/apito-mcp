# apito-mcp — Handoff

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
