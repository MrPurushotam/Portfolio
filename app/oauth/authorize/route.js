import { createCode, getOrigin, getResource, isConfigured, matchesRedirect, notConfigured, sha256, verify } from '@/lib/mcp/oauth';
import { isAdminLogin } from '@/lib/session';

const escapeHtml = (value) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function page(content, status = 200) {
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Connect to portfolio</title>
<style>
:root { color-scheme: light dark; }
body { font: 16px/1.5 system-ui, sans-serif; max-width: 24rem; margin: 12vh auto; padding: 0 1rem; }
h1 { font-size: 1.4rem; }
label { display: block; margin: 1rem 0; }
input { display: block; box-sizing: border-box; width: 100%; padding: .6rem; font: inherit; }
button { padding: .6rem 1.2rem; margin-right: .5rem; font: inherit; cursor: pointer; }
.target { overflow-wrap: anywhere; font-weight: 600; }
.error { color: light-dark(#b00020, #ff8a80); }
</style>
</head>
<body>${content}</body>
</html>`;
    return new Response(html, {
        status,
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            'Referrer-Policy': 'no-referrer',
            'X-Frame-Options': 'DENY',
            'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
        },
    });
}

const errorPage = (message) =>
    page(`<h1>Can't connect</h1><p>${escapeHtml(message)}</p><p>Start again from your AI client.</p>`, 400);

/** Problems are shown here, never sent to the redirect address, which may not be trustworthy. */
function findProblem(request, params, client) {
    if (!client) return 'This client is not registered, or its registration is no longer valid.';
    if (!matchesRedirect(client.redirectUris, params.get('redirect_uri'))) return 'The return address does not match the registered client.';
    if (params.get('response_type') !== 'code') return 'Unsupported response type.';
    if (params.get('code_challenge_method') !== 'S256' || !/^[\w-]{43}$/.test(params.get('code_challenge') || '')) {
        return 'The client did not provide a valid PKCE challenge.';
    }
    const resource = params.get('resource');
    if (resource && resource.replace(/\/$/, '') !== getResource(request)) return 'The client asked for access to a different server.';
    return null;
}

function consentPage(client, redirectUri, error) {
    const { protocol, host } = new URL(redirectUri);
    const target = protocol === 'https:' || protocol === 'http:' ? host : `${protocol}//${host}`;
    // The form posts back to this same URL, so the request parameters are kept.
    return page(`<h1>Allow "${escapeHtml(client.name)}" to edit your portfolio?</h1>
<p>It will be able to add, change and delete your live content. Access will be sent to:</p>
<p class="target">${escapeHtml(target)}</p>
<p>Client names are not verified. Only continue if you started this yourself.</p>
${error ? `<p class="error" role="alert">${escapeHtml(error)}</p>` : ''}
<form method="post">
<label>Admin email <input name="email" type="email" autocomplete="username" required></label>
<label>Password <input name="password" type="password" autocomplete="current-password" required></label>
<button name="action" value="allow">Allow</button>
<button name="action" value="deny" formnovalidate>Deny</button>
</form>`, error ? 401 : 200);
}

async function handler(request) {
    if (!isConfigured()) return notConfigured();

    const params = new URL(request.url).searchParams;
    const clientId = params.get('client_id');
    const client = verify('client', clientId);
    const problem = findProblem(request, params, client);
    if (problem) return errorPage(problem);

    const redirectUri = params.get('redirect_uri');
    if (request.method !== 'POST') return consentPage(client, redirectUri);

    const form = new URLSearchParams(await request.text());
    const target = new URL(redirectUri);
    if (form.get('action') === 'deny') {
        target.searchParams.set('error', 'access_denied');
    } else if (isAdminLogin(form.get('email')?.trim(), form.get('password'))) {
        target.searchParams.set('code', createCode({
            clientHash: sha256(clientId),
            clientName: client.name,
            redirectUri,
            challenge: params.get('code_challenge'),
            resource: getResource(request),
        }));
    } else {
        return consentPage(client, redirectUri, 'Wrong email or password.');
    }
    if (params.has('state')) target.searchParams.set('state', params.get('state'));
    target.searchParams.set('iss', getOrigin(request));
    return new Response(null, {
        status: 303,
        headers: { Location: target.href, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
    });
}

export { handler as GET, handler as POST };
