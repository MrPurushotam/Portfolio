import crypto from 'crypto';
import jwt from 'jsonwebtoken';

// "secret" used to be the hard-coded fallback and is public in this repo, so it counts as unset.
export function getJwtSecret() {
    const secret = process.env.NEXT_JWT_SECRET;
    return secret && secret !== 'secret' ? secret : null;
}

export function isValidSession(token) {
    const secret = getJwtSecret();
    if (!token || !secret) return false;
    try {
        return jwt.verify(token, secret, { algorithms: ['HS256'] }).role === 'admin';
    } catch {
        return false;
    }
}

const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest();

export function isAdminLogin(email, password) {
    const emails = (process.env.NEXT_EMAIL || '').split(',').map((entry) => entry.trim()).filter(Boolean);
    const expected = process.env.NEXT_PASSWORD;
    return Boolean(expected) && emails.includes(email)
        && crypto.timingSafeEqual(sha256(password), sha256(expected));
}
