import { SITE_URL } from '@/lib/site';

export default function robots() {
    return {
        rules: [
            {
                userAgent: '*',
                allow: ['/', '/api/resume'],
                disallow: ['/admin', '/api/', '/oauth/'],
            },
        ],
        sitemap: `${SITE_URL}/sitemap.xml`,
    };
}
