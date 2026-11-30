import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("ar", "design-reference-library");

export default function Page() {
  return <BlogArticlePage lang="ar" slug="design-reference-library" />;
}
