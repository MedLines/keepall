import { GuidePage, guideMetadata, guideStaticParams } from "../guide-page";

export function generateStaticParams() {
  return guideStaticParams("en");
}

export async function generateMetadata({ params }: PageProps<"/help/[slug]">) {
  return guideMetadata("en", (await params).slug);
}

export default async function Page({ params }: PageProps<"/help/[slug]">) {
  return <GuidePage lang="en" slug={(await params).slug} />;
}
