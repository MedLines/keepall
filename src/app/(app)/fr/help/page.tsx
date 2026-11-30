import { HelpIndexPage, helpIndexMetadata } from "../../help/help-index-page";

export const metadata = helpIndexMetadata("fr");

export default function Page() {
  return <HelpIndexPage lang="fr" />;
}
