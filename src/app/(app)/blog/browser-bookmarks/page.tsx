import { BlogArticlePage, blogArticleMetadata } from "../blog-article";

export const metadata = blogArticleMetadata("en", "browser-bookmarks");

export default function Page() {
  return <BlogArticlePage lang="en" slug="browser-bookmarks" />;
}
