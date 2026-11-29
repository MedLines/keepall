import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("ar", "searchable-screenshots");

export default function Page() {
  return <BlogArticlePage lang="ar" slug="searchable-screenshots" />;
}
