import type { MetadataRoute } from "next";
import { resolverMetadataBase } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = resolverMetadataBase(process.env.NEXT_PUBLIC_APP_URL);
  return [
    {
      url: new URL("/", base).href,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
