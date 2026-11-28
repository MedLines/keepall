import { BlogArticlePage, blogArticleMetadata } from "../blog-article";

export const metadata = blogArticleMetadata("en", "searchable-screenshots");

export default function Page() {
  return <BlogArticlePage lang="en" slug="searchable-screenshots" />;
}
