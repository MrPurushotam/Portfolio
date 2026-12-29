import { SITE_URL } from '@/lib/site';

export default function sitemap() {
    return [
        { url: SITE_URL, priority: 1 },
        { url: `${SITE_URL}/resume`, priority: 0.8 },
        { url: `${SITE_URL}/contact`, priority: 0.5 },
    ];
}
