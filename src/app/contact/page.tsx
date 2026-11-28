import { ContactPage, contactMetadata } from "./contact-page";

export const metadata = contactMetadata("en");

export default function Page() {
  return <ContactPage lang="en" />;
}
