import { BlogArticlePage, blogArticleMetadata } from "../blog-article";

export const metadata = blogArticleMetadata("en", "design-reference-library");

export default function Page() {
  return <BlogArticlePage lang="en" slug="design-reference-library" />;
}
