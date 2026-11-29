import { ContactPage, contactMetadata } from "../../contact/contact-page";

export const metadata = contactMetadata("es");

export default function Page() {
  return <ContactPage lang="es" />;
}
