import type { MetadataRoute } from "next";
import { resolverMetadataBase } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const base = resolverMetadataBase(process.env.NEXT_PUBLIC_APP_URL);
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/llms.txt", "/llms-full.txt"],
    },
    sitemap: new URL("/sitemap.xml", base).href,
  };
}
