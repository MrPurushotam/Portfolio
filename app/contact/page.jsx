import ContactPage from "@/components/ContactPage"
import { pageMetadata } from "@/lib/site";

export const metadata = pageMetadata({
  title: 'Contact',
  description: 'Get in touch with Purushotam Jeswani about full-stack or backend development roles and projects. Send a message or connect on LinkedIn, GitHub or X.',
  path: '/contact',
});
const page = async () => {
  return (
    <ContactPage />
  )
}

export default page