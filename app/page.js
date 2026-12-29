import { Body } from "@/components/Body";
import { readData } from "@/utils/common";
import { fetchGitHubContributions } from "@/lib/githubContributions";
import { pageMetadata, profileJsonLd } from "@/lib/site";

export const metadata = pageMetadata({
  title: 'Purushotam Jeswani | Full-Stack Developer',
  description: 'Purushotam Jeswani is a full-stack developer building web apps and backends with React, Next.js, NestJS, Go and PostgreSQL. See projects, experience and skills.',
  path: '/',
});

const fetchStaticDataServerSide = async () => {
  try {
    const [data, githubHeatmapData] = await Promise.all([
      readData({
        revalidate: 24 * 3600,
        tags: ['projects', 'skills', 'profile', 'resume', 'githubHeatmapTheme', 'experience']
      }),
      fetchGitHubContributions().catch(err => {
        console.error('Error fetching GitHub data:', err);
        return null;
      })
    ]);

    return {
      props: {
        projects: data.projects || [],
        skills: data.skills || [],
        profile: data.profile || {},
        resumeDocId: data.resumeDocId || '',
        githubHeatmapTheme: data.githubHeatmapTheme || 'ocean',
        githubHeatmapData,
        experience: data.experience || [],
      },
    };
  } catch (error) {
    console.error('Error fetching data:', error);
    return {
      props: {
        projects: [],
        skills: [],
        profile: {},
        resumeDocId: '',
        githubHeatmapTheme: 'ocean',
        githubHeatmapData: null,
        experience: [],
      },
    };
  }
};


{/* <div className="bg-yellow-500/30 border border-yellow-400 text-yellow-700 px-4 py-1 text-center" role="alert">
  <p className="font-bold">Under Construction</p>
  <p className="text-sm">This website is currently in the build phase and might break.</p>
</div> */}

export default async function Home() {
  const data = await fetchStaticDataServerSide();
  const { projects, skills, profile, resumeDocId, githubHeatmapTheme, githubHeatmapData, experience } = data.props;
  return (
    <>
      <script
        type="application/ld+json"
        // Escaping "<" stops content from closing the script tag early.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profileJsonLd({ profile, skills, experience })).replace(/</g, '\\u003c') }}
      />
      <Body projects={projects} skills={skills} profile={profile} resumeDocId={resumeDocId} githubHeatmapTheme={githubHeatmapTheme} githubHeatmapData={githubHeatmapData} experience={experience} />
    </>
  );
}
