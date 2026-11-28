import { BlogIndexPage, blogIndexMetadata } from "./blog-index-page";

export const metadata = blogIndexMetadata("en");

export default function Page() {
  return <BlogIndexPage lang="en" />;
}
