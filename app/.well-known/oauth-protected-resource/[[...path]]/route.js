import { getOrigin, getResource, isConfigured, notConfigured, oauthJson } from '@/lib/mcp/oauth';

export const dynamic = 'force-dynamic';

export function GET(request) {
    if (!isConfigured()) return notConfigured();
    return oauthJson({
        resource: getResource(request),
        authorization_servers: [getOrigin(request)],
        bearer_methods_supported: ['header'],
        resource_name: 'Portfolio',
    });
}
