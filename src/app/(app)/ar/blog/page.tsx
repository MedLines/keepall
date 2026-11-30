import { BlogIndexPage, blogIndexMetadata } from "../../blog/blog-index-page";

export const metadata = blogIndexMetadata("ar");

export default function Page() {
  return <BlogIndexPage lang="ar" />;
}
