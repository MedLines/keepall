import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("fr", "searchable-screenshots");

export default function Page() {
  return <BlogArticlePage lang="fr" slug="searchable-screenshots" />;
}
