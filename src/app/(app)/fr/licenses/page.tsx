import { LicensesPage, licensesMetadata } from "../../licenses/licenses-page";

export const metadata = licensesMetadata("fr");

export default function Page() {
  return <LicensesPage lang="fr" />;
}
