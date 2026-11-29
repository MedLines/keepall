import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("ar", "browser-bookmarks");

export default function Page() {
  return <BlogArticlePage lang="ar" slug="browser-bookmarks" />;
}
