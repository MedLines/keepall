import { BlogArticlePage, blogArticleMetadata } from "../blog-article";

export const metadata = blogArticleMetadata("en", "keepall-vs-milanote");

export default function Page() {
  return <BlogArticlePage lang="en" slug="keepall-vs-milanote" />;
}
