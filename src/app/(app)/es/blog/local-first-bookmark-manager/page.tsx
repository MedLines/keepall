import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("es", "local-first-bookmark-manager");

export default function Page() {
  return <BlogArticlePage lang="es" slug="local-first-bookmark-manager" />;
}
