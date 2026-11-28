import { AboutPage, aboutMetadata } from "./about-page";

export const metadata = aboutMetadata("en");

export default function Page() {
  return <AboutPage lang="en" />;
}
