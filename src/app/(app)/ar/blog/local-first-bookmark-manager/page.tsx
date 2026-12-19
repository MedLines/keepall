import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("ar", "local-first-bookmark-manager");

export default function Page() {
  return <BlogArticlePage lang="ar" slug="local-first-bookmark-manager" />;
}
