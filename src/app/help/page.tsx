import { HelpIndexPage, helpIndexMetadata } from "./help-index-page";

export const metadata = helpIndexMetadata("en");

export default function Page() {
  return <HelpIndexPage lang="en" />;
}
