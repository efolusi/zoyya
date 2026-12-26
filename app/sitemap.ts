import type { MetadataRoute } from "next"
import { LANGS, PAGES, pathOf } from "@/lib/site/i18n"
import { PRODUCTION_HOST, isProductionHost } from "@/lib/seo/hosts"
import { pageLastModified } from "@/lib/seo/lastmod"
import { DOC_PAGES, docPath, restOf } from "@/lib/docs/site"

/**
 * Every page a visitor can read: the six pages and the pages below /docs, in both languages. Each entry names the other language as
 * its alternate, as the page does with `hreflang`, and the date its content last changed (lib/seo/lastmod.ts),
 * left out where the build had no history to read it from. The 404 and /healthz are not pages to index.
 */
export const PUBLIC_PATHS = LANGS.flatMap((lang) => [...PAGES.map((page) => pathOf(lang, page)), ...DOC_PAGES.map((page) => docPath(lang, restOf(page)))])

export default function sitemap(): MetadataRoute.Sitemap {
  // Non-production hosts answer Disallow: / in robots.txt, so there is nothing
  // to advertise: an empty urlset rather than a list of preview URLs.
  if (!isProductionHost()) return []
  const url = (path: string) => `https://${PRODUCTION_HOST}${path}`
  const docs = pageLastModified("reference")
  const main = LANGS.flatMap((lang) =>
    PAGES.map((page) => ({
      url: url(pathOf(lang, page)),
      ...(pageLastModified(page) ? { lastModified: pageLastModified(page) } : {}),
      changeFrequency: "weekly" as const,
      priority: page === "home" ? 1 : 0.8,
      alternates: { languages: { en: url(pathOf("en", page)), id: url(pathOf("id", page)) } },
    })),
  )
  const below = LANGS.flatMap((lang) =>
    DOC_PAGES.map((page) => ({
      url: url(docPath(lang, restOf(page))),
      ...(docs ? { lastModified: docs } : {}),
      changeFrequency: "weekly" as const,
      priority: 0.6,
      alternates: { languages: { en: url(docPath("en", restOf(page))), id: url(docPath("id", restOf(page))) } },
    })),
  )
  return [...main, ...below]
}
