import type { MetadataRoute } from "next";
import { currentEdition } from "@/data";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(currentEdition.baseDate);
  return [
    { url: `${SITE_URL}/`, lastModified, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/modes`, lastModified, changeFrequency: "monthly", priority: 0.8 },
  ];
}
