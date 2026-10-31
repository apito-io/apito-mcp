/**
 * Compatibility Worker. Tool execution lives on the engine /mcp route.
 * This entry remains so an old Cloudflare route fails closed instead of
 * accepting apt_ tokens or query-string credentials.
 */

const gone = {
    error: "gone",
    message:
        "This Worker no longer serves MCP tools. Point the client at the engine endpoint and complete OAuth in the Console.",
    endpoints: {
        cloud: "https://mcp.apito.io/mcp",
        local: "http://localhost:4055/mcp",
    },
};

const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, Accept, MCP-Protocol-Version, Mcp-Session-Id",
    Vary: "Origin",
};

export default {
    async fetch(request: Request): Promise<Response> {
        if (request.method === "OPTIONS") {
            return new Response(null, { status: 204, headers: cors });
        }
        return Response.json(gone, { status: 410, headers: cors });
    },
};
