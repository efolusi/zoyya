import { describe, expect, it } from "vitest"
import manifest from "../app/manifest"
import { CRUMB, DOCS_HEADLINE, pageJsonLd } from "../lib/seo/json-ld"
import { llmsTxt } from "../lib/seo/llms"
import { NOT_FOUND_TITLE } from "../lib/seo/not-found"
import { LANGS, PAGES } from "../lib/site/i18n"
import { NOTICE, PAGE_META, pageMetadata, siteMetadata } from "../lib/site/meta"

// The product name a person reads starts with a capital: "Zoyya". The command, packages, hosts and paths stay
// lower case, so a lower-case "zoyya" counts only when it stands as a word: not joined to / . @ _ - and not
// the command written in backticks.
const LOWER = /(?<![/.@_`-])\bzoyya\b(?![/.@_`d-])/

const texts = (): [string, string][] => {
  const out: [string, string][] = []
  for (const lang of LANGS) {
    for (const page of PAGES) {
      out.push([`PAGE_META.${page}.${lang}.title`, PAGE_META[page][lang].title])
      out.push([`PAGE_META.${page}.${lang}.description`, PAGE_META[page][lang].description])
      out.push([`CRUMB.${page}.${lang}`, CRUMB[page][lang]])
      const og = pageMetadata(lang, page).openGraph as { siteName?: string }
      out.push([`openGraph.siteName (${lang}, ${page})`, og.siteName ?? ""])
      for (const node of pageJsonLd(lang, page)["@graph"] as Record<string, unknown>[]) {
        for (const key of ["name", "headline"]) if (typeof node[key] === "string") out.push([`JSON-LD ${node["@type"]}.${key} (${lang}, ${page})`, node[key] as string])
      }
    }
    out.push([`DOCS_HEADLINE.${lang}`, DOCS_HEADLINE[lang]])
    out.push([`NOTICE.${lang}.notFound.home`, NOTICE[lang].notFound.home])
    const site = siteMetadata(lang)
    out.push([`site title (${lang})`, JSON.stringify(site.title)])
  }
  const m = manifest()
  out.push(["manifest.name", m.name ?? ""], ["manifest.short_name", m.short_name ?? ""])
  for (const lang of LANGS) out.push([`NOT_FOUND_TITLE.${lang}`, NOT_FOUND_TITLE[lang]])
  for (const line of llmsTxt().split("\n")) out.push([`llms.txt: ${line}`, line.replace(/https?:\/\/\S+/g, "")])
  return out
}

describe("the product name in titles, share cards, JSON-LD and llms.txt", () => {
  it("is written Zoyya, never zoyya as a word", () => {
    const lower = texts().filter(([, text]) => LOWER.test(text)).map(([where]) => where)
    expect(lower).toEqual([])
  })

  it("names the site Zoyya in the home title, the WebSite record and the manifest", () => {
    expect(PAGE_META.home.en.title.startsWith("Zoyya: ")).toBe(true)
    const site = (pageJsonLd("en", "home")["@graph"] as Record<string, unknown>[]).find((n) => n["@type"] === "WebSite")
    expect(site?.name).toBe("Zoyya")
    expect(manifest().name).toBe("Zoyya")
  })

  it("catches a lower-case name, so the check above can fail", () => {
    expect(LOWER.test("Get zoyya")).toBe(true)
    expect(LOWER.test("sudo zoyya-1.rpm, zoyyad, `zoyya status`, zoyya.efolusi.com")).toBe(false)
  })
})
