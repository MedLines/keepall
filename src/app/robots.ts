import type { MetadataRoute } from "next";
import { WEBSITE_ORIGIN } from "./website-routes";

/** Lets every crawler in and points it at the sitemap. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${WEBSITE_ORIGIN}/sitemap.xml`,
    host: WEBSITE_ORIGIN,
  };
}
