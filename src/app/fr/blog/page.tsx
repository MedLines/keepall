import { BlogIndexPage, blogIndexMetadata } from "../../blog/blog-index-page";

export const metadata = blogIndexMetadata("fr");

export default function Page() {
  return <BlogIndexPage lang="fr" />;
}
