import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { SitePage } from "../components/site/chrome"
import { RELEASE_TAG } from "../lib/addresses"
import { CLI_HOLDER } from "../lib/legal"
import { DOCS_HEADLINE, pageJsonLd, serialiseJsonLd } from "../lib/seo/json-ld"
import { LANGS, PAGES, pathOf, type Lang, type Page } from "../lib/site/i18n"
import { PAGE_META } from "../lib/site/meta"

type Node = Record<string, unknown>
const graph = (lang: Lang, page: Page, modified?: string) => (pageJsonLd(lang, page, modified)["@graph"] as Node[])
const ofType = (nodes: Node[], type: string) => nodes.find((n) => n["@type"] === type)
const ORG = { "@id": "https://efolusi.com/#organization" }
const HOLDER = { "@id": "https://efolusi.com/#holder" }

// The shared shape of every Efolusi site: the company is one record on efolusi.com, joined by its @id.
describe("the structured data", () => {
  it.each(LANGS)("on the home page (%s): the Organization reference, WebSite, SoftwareApplication and its holder", (lang) => {
    const nodes = graph(lang, "home")
    expect(nodes.map((n) => n["@type"])).toEqual(["Organization", "WebSite", "SoftwareApplication", "Person"])
    expect(ofType(nodes, "Organization")).toEqual({
      "@type": "Organization",
      "@id": "https://efolusi.com/#organization",
      name: "Efolusi",
      legalName: "PT Efolusi Dunia Teknologi",
      url: "https://efolusi.com",
    })
    expect(ofType(nodes, "WebSite")).toEqual({
      "@type": "WebSite",
      "@id": "https://zoyya.efolusi.com/#website",
      url: "https://zoyya.efolusi.com",
      name: "Zoyya",
      inLanguage: ["en", "id"],
      publisher: ORG,
    })
    expect(ofType(nodes, "SoftwareApplication")).toEqual({
      "@type": "SoftwareApplication",
      "@id": "https://zoyya.efolusi.com/#software",
      name: "Zoyya",
      description: PAGE_META.home[lang].description,
      url: `https://zoyya.efolusi.com${pathOf(lang, "home")}`,
      applicationCategory: "SecurityApplication",
      operatingSystem: "Linux",
      softwareVersion: RELEASE_TAG.replace(/^v/, ""),
      license: "https://github.com/sgnd/zoyya/blob/main/LICENSE",
      sameAs: ["https://github.com/sgnd/zoyya"],
      offers: { "@type": "Offer", price: "0", priceCurrency: "IDR" },
      author: HOLDER,
      copyrightHolder: HOLDER,
      publisher: HOLDER,
    })
    expect(ofType(nodes, "Person")).toEqual({ "@type": "Person", "@id": "https://efolusi.com/#holder", name: CLI_HOLDER })
  })

  it("on every other page: a breadcrumb from home to the page, in the page's language", () => {
    for (const lang of LANGS) {
      for (const page of PAGES.filter((p) => p !== "home")) {
        const crumb = ofType(graph(lang, page), "BreadcrumbList")
        const items = crumb?.itemListElement as Node[]
        expect(items.map((i) => [i.position, i.item])).toEqual([
          [1, `https://zoyya.efolusi.com${pathOf(lang, "home")}`],
          [2, `https://zoyya.efolusi.com${pathOf(lang, page)}`],
        ])
      }
    }
    expect((ofType(graph("id", "pricing"), "BreadcrumbList")?.itemListElement as Node[])[1].name).toBe("Harga")
  })

  it("on the docs page: a TechArticle with the h1, dated by its content, or with no date when there is none", () => {
    const article = ofType(graph("id", "docs", "2026-12-23"), "TechArticle")
    expect(article).toMatchObject({
      headline: DOCS_HEADLINE.id,
      description: PAGE_META.docs.id.description,
      url: "https://zoyya.efolusi.com/id/docs",
      inLanguage: "id",
      dateModified: "2026-12-23",
      about: { "@id": "https://zoyya.efolusi.com/#software" },
      isPartOf: { "@id": "https://zoyya.efolusi.com/#website" },
      author: { "@id": "https://efolusi.com/#holder" },
      copyrightHolder: { "@id": "https://efolusi.com/#holder" },
      publisher: { "@id": "https://efolusi.com/#holder" },
    })
    expect(ofType(graph("en", "docs", undefined), "TechArticle")).not.toHaveProperty("dateModified")
  })

  it("carries no rating, review, award or count: nothing true to put in them", () => {
    for (const lang of LANGS) for (const page of PAGES) expect(JSON.stringify(pageJsonLd(lang, page))).not.toMatch(/aggregateRating|review|award|userCount|interactionStatistic/i)
  })

  it("is escaped so that no text in it can close the script tag", () => {
    expect(serialiseJsonLd({ a: "</script><b>" })).toBe('{"a":"\\u003c/script>\\u003cb>"}')
  })

  it.each(PAGES)("is in the served markup of %s, once, and parses back to the same graph", (page) => {
    for (const lang of LANGS) {
      const html = renderToStaticMarkup(createElement(SitePage, { lang, page, children: null }))
      const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1])
      expect(blocks).toHaveLength(1)
      expect(JSON.parse(blocks[0])).toEqual(pageJsonLd(lang, page))
    }
  })
})
