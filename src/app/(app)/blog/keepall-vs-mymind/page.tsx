import { BlogArticlePage, blogArticleMetadata } from "../blog-article";

export const metadata = blogArticleMetadata("en", "keepall-vs-mymind");

export default function Page() {
  return <BlogArticlePage lang="en" slug="keepall-vs-mymind" />;
}
