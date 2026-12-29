import { createMcpHandler } from '@modelcontextprotocol/server';
import { authenticateClient, unauthorized } from '@/lib/mcp/auth';
import { createPortfolioServer } from '@/lib/mcp/server';

export const runtime = 'nodejs';
export const maxDuration = 60;

const mcp = createMcpHandler(createPortfolioServer, {
    maxSubscriptions: 0, // the tool list never changes, and a never-ending stream would block the await below
    onerror: (error) => console.error('MCP error:', error.message),
});

async function handler(request) {
    const client = authenticateClient(request);
    if (!client) return unauthorized(request);

    console.log(`MCP request from client ${JSON.stringify(client)}`);

    // The SDK may stream its reply and run the tool after returning. Next.js only applies
    // revalidateTag calls made before the route returns, so wait for the reply to finish.
    const response = await mcp.fetch(request);
    const body = response.body ? await response.arrayBuffer() : null;
    return new Response(body, { status: response.status, headers: response.headers });
}

export { handler as GET, handler as POST, handler as DELETE };
