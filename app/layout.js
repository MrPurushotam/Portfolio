import { Inter, Allison, League_Spartan, Markazi_Text } from "next/font/google";
import "./globals.css";
import Provider from "@/utils/Provider";
import Appbar from "@/components/Appbar";
import Footer from "@/components/Footer";
import OnekoCat from "@/components/common/OnekoCat";
import ClarityScript from "@/components/ClarityScript";
import { readData } from "@/utils/common";
import { SITE_NAME, SITE_URL, pageMetadata } from "@/lib/site";

const inter = Inter({ subsets: ["latin"], display: 'swap', variable: '--font-inter' });

const allison = Allison({
  subsets: ["latin"],
  weight: "400",
  display: 'swap',
  variable: '--font-allison'
});

const leagueSpartan = League_Spartan({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: 'swap',
  variable: '--font-league-spartan'

});

const markaziText = Markazi_Text({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: 'swap',
  variable: '--font-markazi'

});

const fetchStaticDataServerSide = async () => {
  try {
    const data = await readData({
      revalidate: 8 * 3600,
      tags: ['projects', 'skills', 'profile', 'resume']
    });

    return {
      props: {
        projects: data.projects || [],
        skills: data.skills || [],
        profile: data.profile || {},
        resumeDocId: data.resumeDocId || '',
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
      },
    };
  }
};


export const metadata = {
  metadataBase: new URL(SITE_URL),
  ...pageMetadata({
    title: 'Purushotam Jeswani | Full-Stack Developer',
    description: 'Portfolio of Purushotam Jeswani, a full-stack developer working with React, Next.js, Node.js, NestJS, Go and PostgreSQL.',
  }),
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  icons: {
    icon: [
      { url: '/favicon-96x96.png', type: 'image/png', sizes: '96x96' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: { url: '/apple-touch-icon.png', sizes: '180x180' },
  },
  appleWebApp: { title: 'Purushotam Portfolio' },
  manifest: '/site.webmanifest',
  verification: { google: 'Hyq7_rXCrzF3ib_AhDf781L1pYQmFT7oZilFhKZVWCY' },
};

export default async function RootLayout({ children }) {
  const data = await fetchStaticDataServerSide();
  const { resumeDocId } = data.props;
  return (
    <Provider>
      <html lang="en" className={`${inter.variable} ${allison.variable} ${leagueSpartan.variable} ${markaziText.variable}`}>
        <head>
          <link
            rel="stylesheet"
            href="https://cdnjs.cloudflare.com/ajax/libs/normalize/8.0.1/normalize.min.css"
          />


          <script defer src="https://cloud.umami.is/script.js" data-website-id="ec3938ba-2480-4751-ba61-cf71aee6d9e8"></script>
        </head>
        <body className={inter.className}>
          <ClarityScript />
          <div className="flex flex-col">
            <Appbar />
            <div className="flex-1">
              <OnekoCat />
              {children}
            </div>
            <Footer resumeDocId={resumeDocId} />
          </div>
        </body>
      </html>
    </Provider>
  );
}
