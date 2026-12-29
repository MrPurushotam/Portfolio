import {
    consumeCode, createTokens, getResource, isConfigured, notConfigured, oauthError, oauthJson, sha256, verify,
} from '@/lib/mcp/oauth';

export async function POST(request) {
    if (!isConfigured()) return notConfigured();

    const params = new URLSearchParams(await request.text());
    const clientId = params.get('client_id');
    if (!verify('client', clientId)) return oauthError('invalid_client', 'Unknown client. Register again.', 401);

    const kind = { authorization_code: 'code', refresh_token: 'refresh' }[params.get('grant_type')];
    if (!kind) return oauthError('unsupported_grant_type', 'Use authorization_code or refresh_token.');

    const grant = verify(kind, params.get(kind === 'code' ? 'code' : 'refresh_token'));
    if (!grant || grant.clientHash !== sha256(clientId) || grant.resource !== getResource(request)) {
        return oauthError('invalid_grant', 'This grant is invalid or has expired. Sign in again.');
    }

    if (kind === 'code') {
        const validRequest = grant.redirectUri === params.get('redirect_uri')
            && grant.challenge === sha256(params.get('code_verifier') || '');
        if (!validRequest || !consumeCode(grant)) {
            return oauthError('invalid_grant', 'This code does not match the request or was already used.');
        }
    }
    return oauthJson(createTokens(grant));
}
