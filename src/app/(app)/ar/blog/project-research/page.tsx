import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("ar", "project-research");

export default function Page() {
  return <BlogArticlePage lang="ar" slug="project-research" />;
}
