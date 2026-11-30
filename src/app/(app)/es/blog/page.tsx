import { BlogIndexPage, blogIndexMetadata } from "../../blog/blog-index-page";

export const metadata = blogIndexMetadata("es");

export default function Page() {
  return <BlogIndexPage lang="es" />;
}
