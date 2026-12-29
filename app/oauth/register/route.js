import { createClientId, isAllowedRedirect, isConfigured, notConfigured, oauthError, oauthJson } from '@/lib/mcp/oauth';

// Open to anyone, as MCP clients register themselves. Registering grants no access:
// the owner still has to approve the client on /oauth/authorize.
export async function POST(request) {
    if (!isConfigured()) return notConfigured();

    const body = await request.json().catch(() => null);
    const redirectUris = body?.redirect_uris;
    if (!Array.isArray(redirectUris) || redirectUris.length < 1 || redirectUris.length > 5
        || !redirectUris.every(isAllowedRedirect)) {
        return oauthError('invalid_redirect_uri', 'Provide 1-5 redirect_uris using https, a localhost address or an app link.');
    }

    const name = typeof body.client_name === 'string' && body.client_name.trim()
        ? body.client_name.trim().slice(0, 80)
        : 'Unnamed client';
    return oauthJson({
        client_id: createClientId(name, redirectUris),
        client_name: name,
        redirect_uris: redirectUris,
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        token_endpoint_auth_method: 'none',
    }, 201);
}
