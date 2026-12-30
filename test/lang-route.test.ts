import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { withPageCache } from "../lib/cache"
import { languageRedirect } from "../lib/lang-route"

// The language rule of every Efolusi site: the stored choice, then the browser language, then the country,
// then English. Every page has a fixed address under /en or /id; only the root `/` picks between them.
const at = (path: string, headers: Record<string, string> = {}) => new Request(`https://zoyya.efolusi.com${path}`, { headers })
const page = (cache = "public, max-age=0, must-revalidate") =>
  new Response("<html></html>", { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": cache } })
const pick = (headers: Record<string, string> = {}) => languageRedirect(at("/", headers))?.headers.get("location")

describe("the root, the picker", () => {
  it("1. follows the stored choice over the browser and the country", () => {
    expect(pick({ cookie: "lang=id", "accept-language": "en-US,en;q=0.9", "cf-ipcountry": "US" })).toBe("/id")
    expect(pick({ cookie: "theme=x; lang=en", "accept-language": "id-ID", "cf-ipcountry": "ID" })).toBe("/en")
  })

  it("2. follows the browser language when nothing is stored, in and out of Indonesia", () => {
    expect(pick({ "accept-language": "id-ID,id;q=0.9,en;q=0.8", "cf-ipcountry": "US" })).toBe("/id")
    expect(pick({ "accept-language": "id-ID,id;q=0.9", "cf-ipcountry": "ID" })).toBe("/id")
    expect(pick({ "accept-language": "en-US,en;q=0.9", "cf-ipcountry": "ID" })).toBe("/en")
    expect(pick({ "accept-language": "en-US,en;q=0.9", "cf-ipcountry": "US" })).toBe("/en")
  })

  it("3. follows the country when no browser language of the site is named", () => {
    expect(pick({ "accept-language": "fr-FR,de;q=0.8", "cf-ipcountry": "ID" })).toBe("/id")
    expect(pick({ "cf-ipcountry": "ID" })).toBe("/id")
    expect(pick({ "cf-ipcountry": "US" })).toBe("/en")
  })

  it("4. is English when nothing names a language", () => {
    expect(pick()).toBe("/en")
    expect(pick({ "accept-language": "*", "cf-ipcountry": "US" })).toBe("/en")
  })

  it("is always a 307 kept out of every shared cache, with the query kept", () => {
    for (const headers of [{}, { "cf-ipcountry": "ID" }] as Record<string, string>[]) {
      const r = languageRedirect(at("/?ref=a", headers))
      expect(r?.status).toBe(307)
      expect(r?.headers.get("location")).toMatch(/^\/(en|id)\?ref=a$/)
      expect(r?.headers.get("cache-control")).toBe("private, no-store")
      expect(r?.headers.get("vary")).toBe("Cookie, Accept-Language")
      expect(r?.headers.get("set-cookie")).toBeNull()
    }
  })
})

describe("the fixed addresses", () => {
  it("/en, /id and every page below them answer the page, whatever the visitor", () => {
    const visitor = { cookie: "lang=id", "accept-language": "id-ID", "cf-ipcountry": "ID" }
    for (const path of ["/en", "/en/", "/en/pricing", "/en/docs/commands/rule-create", "/id", "/id/", "/id/pricing", "/id/docs/guides/rules"]) {
      expect(languageRedirect(at(path, visitor)), path).toBeNull()
      expect(languageRedirect(at(path)), path).toBeNull()
    }
  })

  it("leave files and other addresses alone", () => {
    for (const path of ["/healthz", "/sitemap.xml", "/robots.txt", "/llms.txt", "/og/en.png", "/_next/static/x.js", "/english", "/pricingx", "/nope"]) expect(languageRedirect(at(path, { cookie: "lang=id" })), path).toBeNull()
  })
})

describe("the old English addresses", () => {
  it("answer a permanent 308 to the same page under /en, with the query, and store nothing", () => {
    for (const [from, to] of [
      ["/pricing", "/en/pricing"],
      ["/compare", "/en/compare"],
      ["/security", "/en/security"],
      ["/download", "/en/download"],
      ["/docs", "/en/docs"],
      ["/docs/commands/rule-create?x=1", "/en/docs/commands/rule-create?x=1"],
      ["/docs/guides/rules", "/en/docs/guides/rules"],
    ]) {
      const r = languageRedirect(at(from, { cookie: "lang=id", "cf-ipcountry": "ID" }))
      expect(r?.status, from).toBe(308)
      expect(r?.headers.get("location"), from).toBe(to)
      expect(r?.headers.get("set-cookie"), from).toBeNull()
    }
  })

  it("never lead off the site: a path that looks like another host is not moved, and a moved one starts with /en/", () => {
    for (const path of ["//example.com", "/\\example.com", "//example.com/pricing", "///pricing"]) {
      const r = languageRedirect(at(path))
      expect(r?.headers.get("location") ?? "/en/", path).toMatch(/^\/en\//)
    }
    expect(languageRedirect(at("//example.com"))).toBeNull()
    expect(languageRedirect(new Request("https://zoyya.efolusi.com/\\example.com"))).toBeNull()
    expect(languageRedirect(at("/docs//example.com"))?.headers.get("location")).toBe("/en/docs//example.com")
  })
})

describe("the stored choice", () => {
  it("is read by the picker: a reader in Indonesia who chose English goes to /en", () => {
    expect(pick({ cookie: "lang=en", "cf-ipcountry": "ID" })).toBe("/en")
    expect(pick({ cookie: "lang=en", "accept-language": "id-ID,id;q=0.9", "cf-ipcountry": "ID" })).toBe("/en")
    expect(pick({ cookie: "lang=id", "cf-ipcountry": "US" })).toBe("/id")
  })

  it("is never written by a page answer: the Worker passes a page through the cache rule only", () => {
    const worker = readFileSync("worker.ts", "utf8")
    expect(worker).toContain("return languageRedirect(request) ?? withPageCache(await handler.fetch(request, env, ctx))")
    expect(worker).not.toMatch(/set-cookie/i)
    expect(readFileSync("lib/lang-route.ts", "utf8")).not.toMatch(/["'`]set-cookie["'`]|languageCookie/i)
    for (const path of ["/en", "/en/pricing", "/id", "/id/docs/guides/install"]) {
      for (const cookie of ["", "lang=en", "lang=id"]) {
        const request = at(path, cookie ? { cookie, "cf-ipcountry": "ID" } : { "cf-ipcountry": "ID" })
        expect(languageRedirect(request), path).toBeNull()
        const r = withPageCache(page("public, s-maxage=31536000"))
        expect(r.headers.get("set-cookie"), `${path} ${cookie}`).toBeNull()
        expect(r.headers.get("cache-control"), path).toBe("public, max-age=0, must-revalidate")
      }
    }
  })

  it("is written by the page's own script, on every page of both languages", () => {
    const root = readFileSync("components/shared/root-document.tsx", "utf8")
    expect(root).toContain("<RememberLanguage lang={lang} />")
    expect(readFileSync("components/shared/remember-language.tsx", "utf8")).toContain("document.cookie = languageCookie(lang)")
  })
})
