import { BlogArticlePage, blogArticleMetadata } from "../blog-article";

export const metadata = blogArticleMetadata("en", "keepall-vs-raindrop");

export default function Page() {
  return <BlogArticlePage lang="en" slug="keepall-vs-raindrop" />;
}
