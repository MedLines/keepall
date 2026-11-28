import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("fr", "project-research");

export default function Page() {
  return <BlogArticlePage lang="fr" slug="project-research" />;
}
