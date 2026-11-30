import { ExtensionPrivacyPage, extensionPrivacyMetadata } from "./extension-privacy-page";

export const metadata = extensionPrivacyMetadata("en");

export default function Page() {
  return <ExtensionPrivacyPage lang="en" />;
}
