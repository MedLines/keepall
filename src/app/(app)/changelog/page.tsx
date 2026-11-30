import { ChangelogPage, changelogMetadata } from "./changelog-page";

export const metadata = changelogMetadata("en");

export default function Page() {
  return <ChangelogPage lang="en" />;
}
