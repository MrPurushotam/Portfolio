import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { getJwtSecret } from '../session';

// A small OAuth 2.1 server for the MCP endpoint. Nothing is stored: client IDs, codes and
// tokens are all signed JWTs that expire on their own.

const MIN_SECRET_LENGTH = 32;
export const ACCESS_TOKEN_SECONDS = 60 * 60;
const REFRESH_TOKEN_SECONDS = 30 * 24 * 60 * 60; // renewed on every use
const CODE_SECONDS = 60;

/**
 * Client IDs are signed and handed to anyone who registers, so a short secret could be
 * guessed offline. The password is part of the key, so changing it disconnects every client.
 */
function signingKey() {
    const secret = getJwtSecret();
    if (!secret || secret.length < MIN_SECRET_LENGTH || !process.env.NEXT_PASSWORD) return null;
    return crypto.createHmac('sha256', secret).update(`mcp-oauth:${process.env.NEXT_PASSWORD}`).digest('hex');
}

export const isConfigured = () => signingKey() !== null;

export function notConfigured() {
    console.error(`MCP sign-in is disabled: set NEXT_PASSWORD, and NEXT_JWT_SECRET to ${MIN_SECRET_LENGTH}+ characters.`);
    return oauthError('server_error', 'MCP sign-in is not configured on this server.', 503);
}

function sign(kind, claims, expiresIn) {
    return jwt.sign({ ...claims, kind }, signingKey(), { algorithm: 'HS256', ...(expiresIn && { expiresIn }) });
}

/** Returns the claims of a token of exactly this kind, or null. */
export function verify(kind, token) {
    const key = signingKey();
    if (!key || !token) return null;
    try {
        const claims = jwt.verify(token, key, { algorithms: ['HS256'] });
        return claims.kind === kind ? claims : null;
    } catch {
        return null;
    }
}

export const createClientId = (name, redirectUris) => sign('client', { name, redirectUris });

export const createCode = (claims) => sign('code', { ...claims, jti: crypto.randomUUID() }, CODE_SECONDS);

export function createTokens({ clientHash, clientName, resource }) {
    const claims = { clientHash, clientName, resource };
    return {
        access_token: sign('access', claims, ACCESS_TOKEN_SECONDS),
        token_type: 'Bearer',
        expires_in: ACCESS_TOKEN_SECONDS,
        refresh_token: sign('refresh', { ...claims, jti: crypto.randomUUID() }, REFRESH_TOKEN_SECONDS),
    };
}

export const sha256 = (value) => crypto.createHash('sha256').update(value).digest('base64url');

// Best effort: this memory is not shared between server instances. A copied code is still
// useless without the client's PKCE verifier, and expires after a minute.
const usedCodes = new Map();
export function consumeCode({ jti, exp }) {
    const now = Date.now() / 1000;
    for (const [key, expiry] of usedCodes) if (expiry < now) usedCodes.delete(key);
    if (usedCodes.has(jti)) return false;
    usedCodes.set(jti, exp);
    return true;
}

export function getOrigin(request) {
    const url = new URL(request.url);
    const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || url.host;
    const protocol = request.headers.get('x-forwarded-proto')?.split(',')[0].trim() || url.protocol.replace(':', '');
    return `${protocol}://${host}`;
}

export const getResource = (request) => `${getOrigin(request)}/api/mcp`;

const LOOPBACK_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
const UNSAFE_PROTOCOLS = ['javascript:', 'data:', 'vbscript:', 'file:', 'blob:', 'about:'];

/** Allows https, http on this computer, and app links such as cursor://. */
export function isAllowedRedirect(value) {
    if (typeof value !== 'string' || value.length > 500 || !URL.canParse(value)) return false;
    const url = new URL(value);
    if (url.hash || url.username || url.password || UNSAFE_PROTOCOLS.includes(url.protocol)) return false;
    return url.protocol !== 'http:' || LOOPBACK_HOSTS.includes(url.hostname);
}

/** Exact match, except that desktop apps may use a different local port each time (RFC 8252). */
export function matchesRedirect(registered, requested) {
    if (!isAllowedRedirect(requested)) return false;
    return registered.some((uri) => {
        if (uri === requested) return true;
        const a = new URL(uri);
        const b = new URL(requested);
        if (a.protocol !== 'http:') return false;
        a.port = b.port = '';
        return a.href === b.href;
    });
}

export function oauthJson(body, status = 200) {
    return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function oauthError(error, description, status = 400) {
    return oauthJson({ error, error_description: description }, status);
}
