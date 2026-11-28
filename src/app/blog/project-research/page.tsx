import { BlogArticlePage, blogArticleMetadata } from "../blog-article";

export const metadata = blogArticleMetadata("en", "project-research");

export default function Page() {
  return <BlogArticlePage lang="en" slug="project-research" />;
}
