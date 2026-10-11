# apito-mcp — Current

## Now — v1.8.0 (2026-10-11)

`preview_relation_transition` is read-only. `migrate_relation` stages with the current `plan_hash` and acknowledgement and does not publish. `add_relation` rejects a storage-changing edit of an existing edge. Data tools take `tenant_id`. Unique keys stage only. Tag **v1.8.0**. Needs engine **v2.5.0** or newer. Toggle Cursor MCP after pull.

## Next

- Restart Cursor MCP after pull if tool schema changed.
- `update_model` copy stays promote-only (2026-09-07).

## Last Updated

2026-10-11
