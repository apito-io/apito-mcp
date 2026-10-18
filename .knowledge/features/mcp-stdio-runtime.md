---
type: feature
title: MCP stdio runtime
description: One bundled server.mjs published as a versioned archive and launched by apito mcp serve
tags: [apito-mcp, cli, stdio]
timestamp: 2026-10-12T00:00:00Z
---

# MCP stdio runtime

## Contract

- `npm run build:stdio` bundles `src/index.ts` to `dist/server.mjs` for Node.js. The Cloudflare Worker build stays separate.
- A tag push runs `.github/workflows/mcp-runtime.yml` and attaches `apito-mcp-<version>.tar.gz` plus `SHA256SUMS` to the GitHub release.
- The CLI downloads that archive over HTTPS, verifies the checksum, rejects paths that leave the destination, and stores it at `~/.apito/mcp/versions/<version>/server.mjs`.
- `apito mcp serve` executes `node` on that file and passes `APITO_AUTH_TOKEN`, `APITO_GRAPHQL_ENDPOINT`, `APITO_MCP_EDITION`, `APITO_ALLOWED_PROJECT_IDS`, and an optional tenant. The normal client config does not contain the token.
- No release asset exists until that workflow runs. Local tests point `APITO_MCP_RELEASE_URL` at a fixture.

## Related

- CLI feature `mcp-connect`
- [mcp-project-scope](mcp-project-scope.md)
