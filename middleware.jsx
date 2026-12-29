import { NextResponse } from 'next/server';
import { isValidSession } from './lib/session';

// Every other API route or method needs an admin session, including new ones added later.
const PublicApis = {
    '/api/all': ['GET', 'HEAD'],
    '/api/contact': ['POST'],
    '/api/github': ['GET', 'HEAD'],
    '/api/login': ['POST'],
    '/api/mcp': ['GET', 'POST', 'DELETE'], // checks its own OAuth access tokens
    '/api/notion': ['GET', 'HEAD'],
    '/api/resume': ['GET', 'HEAD'],
    '/api/visitors': ['GET', 'HEAD', 'POST'],
};

export function middleware(req) {
    const sessionCookie = req.cookies.get('session_token');

    const url = req.nextUrl.clone();
    const isValidToken = isValidSession(sessionCookie?.value);
    if (url.pathname.startsWith('/login') && isValidToken) {
        url.pathname = '/admin';
        return NextResponse.redirect(url);
    }

    if (url.pathname.startsWith('/admin') && !isValidToken) {
        url.pathname = '/login';
        return NextResponse.redirect(url);
    }

    if (url.pathname.startsWith('/api/') && !isValidToken) {
        const path = url.pathname.replace(/\/+$/, '');
        if (!PublicApis[path]?.includes(req.method)) {
            console.log('Blocking access to private API:', path);
            return NextResponse.json(
                { message: 'Unauthorized access. Session expired or invalid.', success: false },
                { status: 401 }
            );
        }
    }

    return NextResponse.next();
}

export const config = {
    runtime: 'nodejs', // jsonwebtoken does not run on the Edge runtime
    matcher: ['/admin/:path*', '/login', '/api/:path*'],
};
