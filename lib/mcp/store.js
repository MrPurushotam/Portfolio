import { revalidateTag } from 'next/cache';
import { storageHeaders } from '../../utils/common';

// readData/writeData in utils/common hide failures and may return day-old or empty data.
// That is fine for rendering, but unsafe for read-modify-write: a failed read would
// overwrite the whole portfolio with blanks. Everything here throws instead.

const CONTENT_TAGS = ['projects', 'skills', 'profile', 'resume', 'githubHeatmapTheme', 'experience'];
const LISTS = ['projects', 'skills', 'experience'];
const MAX_BYTES = 100_000; // JSON storage limit per bin
const TIMEOUT_MS = 15_000;

async function request(options) {
    let response;
    try {
        response = await fetch(process.env.EXTENDED_APIENDPOINT, {
            ...options,
            headers: storageHeaders(),
            cache: 'no-store',
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });
    } catch {
        throw new Error('Could not reach the portfolio storage. Try again later.');
    }
    if (!response.ok) throw new Error(`Portfolio storage returned HTTP ${response.status}.`);
    return response;
}

export async function loadPortfolio() {
    const data = await (await request()).json().catch(() => null);
    const valid = data && typeof data === 'object' && !Array.isArray(data)
        && LISTS.some((key) => key in data)
        && LISTS.every((key) => data[key] === undefined || Array.isArray(data[key]));
    if (!valid) throw new Error('Portfolio storage returned unexpected data, so nothing was changed.');
    for (const key of LISTS) data[key] ??= [];
    return data;
}

// Every write replaces the whole document, so writes run one at a time.
// This covers parallel tool calls on one server instance, not across instances.
let queue = Promise.resolve();

/** Loads fresh data, applies `change` to it, saves it, and returns what `change` returned. */
export function updatePortfolio(change) {
    const run = queue.then(async () => {
        const data = await loadPortfolio();
        const result = change(data);
        const body = JSON.stringify(data);
        if (Buffer.byteLength(body) > MAX_BYTES) {
            throw new Error('This change would exceed the 100 KB storage limit, so it was not saved.');
        }
        try {
            await request({ method: 'PUT', body });
        } finally {
            // Also after a failure: a timed-out write may still have been saved.
            for (const tag of CONTENT_TAGS) revalidateTag(tag, { expire: 0 });
        }
        return result;
    });
    queue = run.catch(() => {});
    return run;
}
