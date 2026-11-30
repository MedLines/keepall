import { AboutPage, aboutMetadata } from "../../about/about-page";

export const metadata = aboutMetadata("fr");

export default function Page() {
  return <AboutPage lang="fr" />;
}
