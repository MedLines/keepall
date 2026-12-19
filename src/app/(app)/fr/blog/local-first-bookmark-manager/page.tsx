import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("fr", "local-first-bookmark-manager");

export default function Page() {
  return <BlogArticlePage lang="fr" slug="local-first-bookmark-manager" />;
}
