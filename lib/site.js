// The address search engines should index. The bare domain redirects here, so canonical
// links and the sitemap must use www. Update this if the primary domain changes.
export const SITE_URL = 'https://www.purushotamjeswani.in';
export const SITE_NAME = 'Purushotam Jeswani';

const SHARE_IMAGE = {
    url: '/og.jpg',
    width: 1200,
    height: 630,
    alt: 'Purushotam Jeswani, Full-Stack Developer',
};

/** Complete metadata for one page. `path` sets its canonical URL. */
export function pageMetadata({ title, description, path }) {
    const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;
    return {
        title: { absolute: fullTitle },
        description,
        alternates: { canonical: path },
        openGraph: {
            title: fullTitle,
            description,
            url: path,
            siteName: SITE_NAME,
            type: 'website',
            locale: 'en_IN',
            images: [SHARE_IMAGE],
        },
        twitter: {
            card: 'summary_large_image',
            title: fullTitle,
            description,
            creator: '@purushotam___j',
            images: [SHARE_IMAGE],
        },
    };
}

/** schema.org data describing the site's owner, built from the live portfolio content. */
export function profileJsonLd({ profile, skills, experience }) {
    const current = experience.find((entry) => /present/i.test(entry.duration || ''));
    return {
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        url: SITE_URL,
        name: `${SITE_NAME} | Portfolio`,
        mainEntity: {
            '@type': 'Person',
            '@id': `${SITE_URL}/#person`,
            name: SITE_NAME,
            url: SITE_URL,
            jobTitle: current?.role || 'Full-Stack Developer',
            ...(typeof profile === 'string' && profile && { image: profile }),
            ...(current && {
                worksFor: {
                    '@type': 'Organization',
                    name: current.company,
                    ...(current.weburl && { url: current.weburl }),
                },
            }),
            alumniOf: { '@type': 'CollegeOrUniversity', name: 'Lovely Professional University' },
            knowsAbout: skills.map((skill) => skill.name.trim()),
            sameAs: [
                'https://github.com/MrPurushotam',
                'https://www.linkedin.com/in/purushotamjeswani',
                'https://x.com/purushotam___j',
                'https://leetcode.com/u/MrPurushotam',
            ],
        },
    };
}
