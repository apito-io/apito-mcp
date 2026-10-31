# Testing

## Client

1. The engine is reachable. Local engine is `http://localhost:5055`. The console and public MCP URL are `http://localhost:4055`.
2. Node.js is installed for the default stdio runtime.
3. Run `apito mcp connect`, then `apito mcp config --client cursor`.
4. Restart the client. It launches `apito mcp serve`. The config has no token.
5. For URL-only setup, use `apito mcp config --transport http`. The client opens `/mcp?request_id=…` and must not be given an `apt_` token.

Ask the client to list models. A `mcp_assistant` token can read. Write and deploy tools return `CAPABILITY_DENIED`.

## This checkout

```bash
pnpm install
pnpm run typecheck
pnpm test:tenant-users
pnpm test:versioning
```

`APITO_MCP_DIR` points `apito mcp serve` at `src/index.ts` through `npx tsx`. Leave it unset to run the installed bundle in `~/.apito/mcp`.
