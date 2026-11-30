import { ChangelogPage, changelogMetadata } from "../../changelog/changelog-page";

export const metadata = changelogMetadata("fr");

export default function Page() {
  return <ChangelogPage lang="fr" />;
}
