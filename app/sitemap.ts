import type { MetadataRoute } from "next"
import { PATHS } from "@/lib/landing/copy"
import { PRODUCTION_HOST, isProductionHost } from "@/lib/seo/hosts"

/**
 * Every page a visitor can read: the landing page in both languages. Each entry
 * names the other language as its alternate, as the page does with `hreflang`.
 * The 404 and /healthz are not pages to index.
 */
export const PUBLIC_PATHS = [PATHS.en, PATHS.id]

export default function sitemap(): MetadataRoute.Sitemap {
  // Non-production hosts answer Disallow: / in robots.txt, so there is nothing
  // to advertise: an empty urlset rather than a list of preview URLs.
  if (!isProductionHost()) return []
  const url = (path: string) => `https://${PRODUCTION_HOST}${path}`
  return PUBLIC_PATHS.map((path) => ({
    url: url(path),
    changeFrequency: "weekly" as const,
    priority: 1,
    alternates: { languages: { en: url(PATHS.en), id: url(PATHS.id) } },
  }))
}
