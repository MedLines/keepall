import { GuidePage, guideMetadata, guideStaticParams } from "../../../help/guide-page";

export function generateStaticParams() {
  return guideStaticParams("ar");
}

export async function generateMetadata({ params }: PageProps<"/ar/help/[slug]">) {
  return guideMetadata("ar", (await params).slug);
}

export default async function Page({ params }: PageProps<"/ar/help/[slug]">) {
  return <GuidePage lang="ar" slug={(await params).slug} />;
}
