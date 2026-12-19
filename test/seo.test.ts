import { afterEach, describe, expect, it, vi } from "vitest"
import { COPY, LANGS, PATHS } from "../lib/landing/copy"
import { landingMetadata, siteMetadata } from "../lib/landing/metadata"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe("the metadata of a landing page", () => {
  it.each(LANGS)("has its own title, description, canonical address and Open Graph (%s)", (lang) => {
    const meta = landingMetadata(lang)
    const c = COPY[lang]
    expect(meta.title).toEqual({ absolute: c.meta.title })
    expect(meta.description).toBe(c.meta.description)
    expect(meta.alternates?.canonical).toBe(PATHS[lang])
    expect(meta.openGraph).toMatchObject({ type: "website", locale: c.ogLocale, url: PATHS[lang], siteName: "zoyya", title: c.meta.title })
    expect(meta.twitter).toMatchObject({ card: "summary_large_image", title: c.meta.title })
  })

  it("lists both languages and a default as alternates, the same on both pages", () => {
    for (const lang of LANGS) {
      expect(landingMetadata(lang).alternates?.languages).toEqual({ en: "/", id: "/id", "x-default": "/" })
    }
  })

  it("is not the same in both languages: each page names itself, not the other", () => {
    expect(landingMetadata("en").alternates?.canonical).not.toBe(landingMetadata("id").alternates?.canonical)
    expect(landingMetadata("en").openGraph?.locale).toBe("en_US")
    expect(landingMetadata("id").openGraph?.locale).toBe("id_ID")
  })

  it("keeps a description of a length a search result shows", () => {
    for (const lang of LANGS) {
      expect(COPY[lang].meta.description.length).toBeLessThanOrEqual(165)
      expect(COPY[lang].meta.title.length).toBeLessThanOrEqual(70)
    }
  })

  it("sets the icons, the Apple icon included, which a file convention alone would lose", () => {
    const meta = siteMetadata("id")
    expect(meta.icons).toEqual({ icon: "/icon.svg", apple: "/apple-icon.png" })
    expect(String(meta.metadataBase)).toBe("https://zoyya.efolusi.com/")
  })
})

describe("robots.txt and the sitemap", () => {
  it("allow the production host, list both pages with their alternates, and keep /healthz out", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "")
    vi.resetModules()
    const robots = (await import("../app/robots")).default()
    expect(robots.rules).toEqual({ userAgent: "*", allow: "/", disallow: ["/healthz", "/_global-error"] })
    expect(robots.sitemap).toBe("https://zoyya.efolusi.com/sitemap.xml")
    const sitemap = (await import("../app/sitemap")).default()
    expect(sitemap.map((entry) => entry.url)).toEqual(["https://zoyya.efolusi.com/", "https://zoyya.efolusi.com/id"])
    for (const entry of sitemap) {
      expect(entry.alternates?.languages).toEqual({ en: "https://zoyya.efolusi.com/", id: "https://zoyya.efolusi.com/id" })
    }
  })

  it("keep the shell of a crash of the root layout (/_global-error) out of search results", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "")
    vi.resetModules()
    const robots = (await import("../app/robots")).default()
    expect(JSON.stringify(robots.rules)).toContain("/_global-error")
  })

  it("close every other host to crawlers, and advertise no page there", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://preview.example.test")
    vi.resetModules()
    const robots = (await import("../app/robots")).default()
    expect(robots.rules).toEqual({ userAgent: "*", disallow: "/" })
    expect(robots.sitemap).toBeUndefined()
    expect((await import("../app/sitemap")).default()).toEqual([])
  })
})
