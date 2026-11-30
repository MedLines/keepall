import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("es", "design-reference-library");

export default function Page() {
  return <BlogArticlePage lang="es" slug="design-reference-library" />;
}
