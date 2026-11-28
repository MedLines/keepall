import { GuidePage, guideMetadata, guideStaticParams } from "../../../help/guide-page";

export function generateStaticParams() {
  return guideStaticParams("fr");
}

export async function generateMetadata({ params }: PageProps<"/fr/help/[slug]">) {
  return guideMetadata("fr", (await params).slug);
}

export default async function Page({ params }: PageProps<"/fr/help/[slug]">) {
  return <GuidePage lang="fr" slug={(await params).slug} />;
}
