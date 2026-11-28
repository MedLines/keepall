import { PrivacyPage, privacyMetadata } from "../../privacy/privacy-page";

export const metadata = privacyMetadata("fr");

export default function Page() {
  return <PrivacyPage lang="fr" />;
}
