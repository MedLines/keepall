import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("es", "searchable-screenshots");

export default function Page() {
  return <BlogArticlePage lang="es" slug="searchable-screenshots" />;
}
