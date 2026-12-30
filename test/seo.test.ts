import { afterEach, describe, expect, it, vi } from "vitest"
import { LANGS, PAGES, pathOf } from "../lib/site/i18n"
import { PAGE_META, pageMetadata, siteMetadata } from "../lib/site/meta"
import { DOC_PAGES, docMetadata, docPath, restOf } from "../lib/docs/site"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe("the metadata of a page", () => {
  it.each(LANGS)("has its own title, description, canonical address and Open Graph on every page (%s)", (lang) => {
    for (const page of PAGES) {
      const meta = pageMetadata(lang, page)
      const c = PAGE_META[page][lang]
      expect(meta.title).toEqual({ absolute: c.title })
      expect(meta.description).toBe(c.description)
      expect(meta.alternates?.canonical).toBe(pathOf(lang, page))
      expect(meta.openGraph).toMatchObject({ type: "website", locale: lang === "en" ? "en_US" : "id_ID", url: pathOf(lang, page), siteName: "Zoyya", title: c.title })
      expect(meta.twitter).toMatchObject({ card: "summary_large_image", title: c.title })
    }
  })

  it("names the page itself as canonical, both fixed addresses as alternates, and the picker as the default", () => {
    expect(pageMetadata("en", "home").alternates?.canonical).toBe("/en")
    expect(pageMetadata("id", "home").alternates?.canonical).toBe("/id")
    expect(pageMetadata("en", "pricing").alternates?.canonical).toBe("/en/pricing")
    expect(pageMetadata("id", "pricing").alternates?.canonical).toBe("/id/pricing")
    for (const lang of LANGS) {
      expect(pageMetadata(lang, "home").alternates?.languages).toEqual({ en: "/en", id: "/id", "x-default": "/" })
      expect(pageMetadata(lang, "pricing").alternates?.languages).toEqual({ en: "/en/pricing", id: "/id/pricing", "x-default": "/" })
    }
  })

  it("does the same on a docs page", () => {
    const page = DOC_PAGES.find((p) => p.kind === "command" && p.slug === "rule-create")!
    expect(docMetadata("en", page).alternates).toEqual({
      canonical: "/en/docs/commands/rule-create",
      languages: { en: "/en/docs/commands/rule-create", id: "/id/docs/commands/rule-create", "x-default": "/" },
    })
    expect(docMetadata("id", page).alternates?.canonical).toBe("/id/docs/commands/rule-create")
  })

  it("is not the same in both languages: each page names itself, not the other", () => {
    for (const page of PAGES) expect(pageMetadata("en", page).alternates?.canonical).not.toBe(pageMetadata("id", page).alternates?.canonical)
    expect(pageMetadata("en", "home").openGraph?.locale).toBe("en_US")
    expect(pageMetadata("id", "home").openGraph?.locale).toBe("id_ID")
  })

  it("keeps a description of a length a search result shows", () => {
    for (const lang of LANGS) {
      for (const page of PAGES) {
        expect(PAGE_META[page][lang].description.length, `${lang} ${page}`).toBeLessThanOrEqual(165)
        expect(PAGE_META[page][lang].title.length, `${lang} ${page}`).toBeLessThanOrEqual(70)
      }
    }
  })

  it("sets the base address and the release marker", () => {
    const meta = siteMetadata("id")
    expect(String(meta.metadataBase)).toBe("https://zoyya.efolusi.com/")
    // The release marker the deploy workflow reads from the first request of a page.
    expect(meta.other).toEqual({ release: process.env.RELEASE_SHA ?? "dev" })
  })
})

describe("robots.txt and the sitemap", () => {
  it("allow the production host, list every page in both languages with their alternates, and keep /healthz out", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "")
    vi.resetModules()
    const route = await import("../app/robots.txt/route")
    const robots = route.robotsTxt()
    // The shared file of every Efolusi site: `*` and the 16 named crawlers, each with the same five lines.
    const groups = robots.trimEnd().split("\n\n")
    expect(groups.pop()).toBe("Sitemap: https://zoyya.efolusi.com/sitemap.xml")
    expect(groups).toHaveLength(17)
    expect(groups[0]).toBe("User-agent: *\nContent-Signal: search=yes, ai-input=yes, ai-train=yes\nAllow: /\nDisallow: /healthz\nDisallow: /_global-error")
    for (const group of groups) expect(group.split("\n").slice(1)).toEqual(groups[0].split("\n").slice(1))
    for (const crawler of ["GPTBot", "ClaudeBot", "Claude-User", "OAI-SearchBot", "PerplexityBot", "Google-Extended"]) expect(robots).toContain(`User-agent: ${crawler}\n`)
    const response = route.GET()
    expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8")
    expect(await response.text()).toBe(robots)
    expect(route.dynamic).toBe("force-static")
    const sitemap = (await import("../app/sitemap")).default()
    const at = (path: string) => `https://zoyya.efolusi.com${path}`
    expect(sitemap.map((entry) => entry.url)).toEqual([
      ...LANGS.flatMap((lang) => PAGES.map((page) => at(pathOf(lang, page)))),
      ...LANGS.flatMap((lang) => DOC_PAGES.map((page) => at(docPath(lang, restOf(page))))),
    ])
    // Every address is a fixed one, under /en or /id; the picker and the old English addresses are not pages.
    for (const { url } of sitemap) expect(url, url).toMatch(/^https:\/\/zoyya\.efolusi\.com\/(en|id)(\/|$)/)
    expect(sitemap[0].url).toBe("https://zoyya.efolusi.com/en")
    expect(sitemap.map((e) => e.url)).toContain("https://zoyya.efolusi.com/id/docs/commands/rule-create")
    for (const page of DOC_PAGES) {
      const rest = restOf(page)
      for (const entry of sitemap.filter((e) => e.url === at(docPath("en", rest)) || e.url === at(docPath("id", rest)))) {
        expect(entry.alternates?.languages).toEqual({ en: at(docPath("en", rest)), id: at(docPath("id", rest)) })
      }
    }
    for (const page of PAGES) {
      for (const entry of sitemap.filter((e) => e.url === at(pathOf("en", page)) || e.url === at(pathOf("id", page)))) {
        expect(entry.alternates?.languages).toEqual({ en: at(pathOf("en", page)), id: at(pathOf("id", page)) })
      }
    }
  })

  it("keep the shell of a crash of the root layout (/_global-error) out of search results", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "")
    vi.resetModules()
    const { robotsTxt } = await import("../app/robots.txt/route")
    expect(robotsTxt()).toContain("Disallow: /_global-error")
  })

  it("close every other host to crawlers, and advertise no page there", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://preview.example.test")
    vi.resetModules()
    const { robotsTxt } = await import("../app/robots.txt/route")
    expect(robotsTxt()).toBe("User-agent: *\nDisallow: /\n")
    expect((await import("../app/sitemap")).default()).toEqual([])
  })
})
