import { ExtensionPrivacyPage, extensionPrivacyMetadata } from "../../extension-privacy/extension-privacy-page";

export const metadata = extensionPrivacyMetadata("fr");

export default function Page() {
  return <ExtensionPrivacyPage lang="fr" />;
}
