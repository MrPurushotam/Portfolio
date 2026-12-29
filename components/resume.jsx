"use client";
import { useEffect, useState } from "react";
import ResumeSkeleton from "./ResumeSkelenton";

const ResumeIntegration = ({ resumeDocId }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [theme, setTheme] = useState('light');
  const resumeLink = resumeDocId ? `/api/resume?docId=${encodeURIComponent(resumeDocId)}` : '/api/resume';

  useEffect(() => {
    const currentTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? 'dark' : 'light';
    setTheme(currentTheme);
  }, []);

  return (
    <div className="w-full p-3 h-dvh flex flex-col gap-3 items-center justify-center bg-gray-100 dark:bg-[#10151b]">
      <h1 className="sr-only">Resume of Purushotam Jeswani</h1>
      {/* Many phone browsers can't show a PDF inside a page. */}
      <a
        href={resumeLink}
        target="_blank"
        rel="noopener noreferrer"
        className="primary-font text-lg font-semibold px-5 py-2 rounded-full bg-red-600 text-white hover:bg-red-700 transition-colors"
      >
        Open resume PDF
      </a>
      {isLoading && (
        <div className="flex flex-col items-center justify-center flex-1 min-h-0 w-full">
          <ResumeSkeleton className="w-full md:w-3/4 lg:w-1/2 mx-auto shadow-md rounded-md overflow-hidden bg-transparent" theme={theme} />
        </div>
      )}
      <iframe
        src={resumeLink}
        onLoad={() => setIsLoading(false)}
        className={`transition-all duration-300 ease-in-out ${isLoading ? "hidden" : "block"} w-full md:w-4/5 flex-1 min-h-0 rounded-sm shadow-md`}
        allowFullScreen
        title="Resume Preview"
      ></iframe>
    </div>
  );
};

export default ResumeIntegration;
