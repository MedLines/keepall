import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("fr", "keepall-vs-raindrop");

export default function Page() {
  return <BlogArticlePage lang="fr" slug="keepall-vs-raindrop" />;
}
