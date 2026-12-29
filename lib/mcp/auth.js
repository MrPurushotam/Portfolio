import { getOrigin, getResource, verify } from './oauth';

/** Returns the name of the client the request's access token was issued to, or null. */
export function authenticateClient(request) {
    const token = request.headers.get('authorization')?.match(/^Bearer +(\S+)$/i)?.[1];
    const claims = verify('access', token);
    return claims && claims.resource === getResource(request) ? claims.clientName : null;
}

/** The header tells MCP clients where to start signing in. */
export function unauthorized(request) {
    const metadata = `${getOrigin(request)}/.well-known/oauth-protected-resource/api/mcp`;
    const invalid = request.headers.has('authorization') ? 'error="invalid_token", ' : '';
    return Response.json(
        { message: 'Unauthorized. Connect with an MCP client that supports OAuth sign-in.', success: false },
        { status: 401, headers: { 'WWW-Authenticate': `Bearer ${invalid}resource_metadata="${metadata}"` } }
    );
}
