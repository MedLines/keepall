import { ContactPage, contactMetadata } from "../../contact/contact-page";

export const metadata = contactMetadata("ar");

export default function Page() {
  return <ContactPage lang="ar" />;
}
