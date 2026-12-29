import ResumeIntegration from "@/components/resume"
import { readData } from "@/utils/common";
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: 'Resume',
  description: 'Resume of Purushotam Jeswani, full-stack developer at CA Monk. View work experience, education, projects and technical skills.',
  path: '/resume',
});
const fetchResumeDocIdServerSide = async () => {
  try {
    const data = await readData({
      revalidate: 8 * 3600,
      tags: ['resume']
    });
    return data.resumeDocId;
  } catch (error) {
    console.log("Error occurred while fetching.", error.message);
    return "";
  }
};

const page = async () => {
  const resumeData = await fetchResumeDocIdServerSide();
  return (
    <ResumeIntegration resumeDocId={resumeData} />
  );
}

export default page;
