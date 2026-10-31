# Remote MCP

The MCP tool server is the Go adapter on the engine router.

- Cloud: `https://mcp.apito.io/mcp`
- Local Studio: `http://localhost:4055/mcp` (nginx proxies protocol traffic to engine `5055`)
- Custom: `https://<apito-host>/mcp`

Clients configure that URL and complete OAuth in the Console. Do not put an `apt_` token in the client config or in a Worker secret. `/mcp` rejects `apt_` bearers and `api_key` query parameters.

`src/worker.ts` is a compatibility response. `/sse` and every other Worker path return 410 and point at the engine endpoint. Do not deploy it as a second tool server.

The TypeScript package remains the stdio runtime for `apito mcp serve` until `APITO_MCP_RUNTIME=http` is the default. `apito mcp update` still installs that runtime.
