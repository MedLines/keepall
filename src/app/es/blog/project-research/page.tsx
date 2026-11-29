import { BlogArticlePage, blogArticleMetadata } from "../../../blog/blog-article";

export const metadata = blogArticleMetadata("es", "project-research");

export default function Page() {
  return <BlogArticlePage lang="es" slug="project-research" />;
}
