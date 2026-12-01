import { LicensesPage, licensesMetadata } from "./licenses-page";

export const metadata = licensesMetadata("en");

export default function Page() {
  return <LicensesPage lang="en" />;
}
