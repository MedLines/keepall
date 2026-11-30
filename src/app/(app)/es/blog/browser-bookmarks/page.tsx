import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("es", "browser-bookmarks");

export default function Page() {
  return <BlogArticlePage lang="es" slug="browser-bookmarks" />;
}
