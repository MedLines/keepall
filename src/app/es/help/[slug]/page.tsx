import { GuidePage, guideMetadata, guideStaticParams } from "../../../help/guide-page";

export function generateStaticParams() {
  return guideStaticParams("es");
}

export async function generateMetadata({ params }: PageProps<"/es/help/[slug]">) {
  return guideMetadata("es", (await params).slug);
}

export default async function Page({ params }: PageProps<"/es/help/[slug]">) {
  return <GuidePage lang="es" slug={(await params).slug} />;
}
