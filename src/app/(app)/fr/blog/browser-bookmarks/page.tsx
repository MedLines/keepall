import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("fr", "browser-bookmarks");

export default function Page() {
  return <BlogArticlePage lang="fr" slug="browser-bookmarks" />;
}
