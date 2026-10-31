/**
 * Schema-aware staff role preview for the four SaaS apps.
 *
 * Dump catalog + roles from MCP (get_permissions_catalog / list_roles), then:
 *
 *   node --experimental-strip-types \
 *     ../../udbhabon/sdk/js-saas-sdk/scripts/reconcile-staff-roles.ts \
 *     --product rosna --catalog catalog.json --roles roles.json
 *
 * Never apply from this wrapper. Production writes go through upsert_role after
 * the preview reports no unexpected drift.
 */
console.log(
  "Use udbhabon/sdk/js-saas-sdk/scripts/reconcile-staff-roles.ts for preview/diff.",
);
