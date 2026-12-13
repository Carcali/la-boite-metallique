import type { MetadataRoute } from "next";

// Served as /robots.txt: the whole site is off-limits to crawlers.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", disallow: "/" },
  };
}
