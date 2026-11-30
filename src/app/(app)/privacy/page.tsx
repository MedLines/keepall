import { PrivacyPage, privacyMetadata } from "./privacy-page";

export const metadata = privacyMetadata("en");

export default function Page() {
  return <PrivacyPage lang="en" />;
}
