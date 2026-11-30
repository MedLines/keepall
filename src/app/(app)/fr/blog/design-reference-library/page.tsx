import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("fr", "design-reference-library");

export default function Page() {
  return <BlogArticlePage lang="fr" slug="design-reference-library" />;
}
