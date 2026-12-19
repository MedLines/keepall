import { BlogArticlePage, blogArticleMetadata } from "../blog-article";

export const metadata = blogArticleMetadata("en", "local-first-bookmark-manager");

export default function Page() {
  return <BlogArticlePage lang="en" slug="local-first-bookmark-manager" />;
}
