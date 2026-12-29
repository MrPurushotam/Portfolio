import { getOrigin, isConfigured, notConfigured, oauthJson } from '@/lib/mcp/oauth';

export const dynamic = 'force-dynamic';

export function GET(request) {
    if (!isConfigured()) return notConfigured();
    const origin = getOrigin(request);
    return oauthJson({
        issuer: origin,
        authorization_endpoint: `${origin}/oauth/authorize`,
        token_endpoint: `${origin}/oauth/token`,
        registration_endpoint: `${origin}/oauth/register`,
        response_types_supported: ['code'],
        grant_types_supported: ['authorization_code', 'refresh_token'],
        token_endpoint_auth_methods_supported: ['none'],
        code_challenge_methods_supported: ['S256'],
        authorization_response_iss_parameter_supported: true,
    });
}
