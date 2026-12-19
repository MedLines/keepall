import { BlogArticlePage, blogArticleMetadata } from "../blog-article";

export const metadata = blogArticleMetadata("en", "keepall-vs-are-na");

export default function Page() {
  return <BlogArticlePage lang="en" slug="keepall-vs-are-na" />;
}
