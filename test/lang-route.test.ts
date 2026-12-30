import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { languageRedirect, withLanguage } from "../lib/lang-route"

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
  it("is written when a page is read in a language the cookie does not name, and that answer is private", () => {
    const r = withLanguage(at("/id/pricing"), page())
    expect(r.headers.get("set-cookie")).toBe("lang=id; Path=/; Max-Age=31536000; SameSite=Lax; Secure")
    expect(r.headers.get("cache-control")).toBe("private, no-store")
    expect(withLanguage(at("/en/pricing", { cookie: "lang=id" }), page()).headers.get("set-cookie")).toContain("lang=en")
  })

  it("is not written when it already names the page's language, or when an English page is read with none", () => {
    for (const [path, cookie] of [["/id", "lang=id"], ["/en/pricing", "lang=en"], ["/en/pricing", ""]]) {
      const r = withLanguage(at(path, cookie ? { cookie } : {}), page())
      expect(r.headers.get("set-cookie"), path).toBeNull()
      expect(r.headers.get("cache-control"), path).toBe("public, max-age=0, must-revalidate")
    }
  })

  it("leaves files and errors alone", () => {
    const css = new Response("x", { headers: { "content-type": "text/css" } })
    expect(withLanguage(at("/id/x.css"), css)).toBe(css)
    const missing = new Response("x", { status: 404, headers: { "content-type": "text/html" } })
    expect(withLanguage(at("/id/nope"), missing)).toBe(missing)
  })

  it("is applied by the Worker in front of every page", () => {
    expect(readFileSync("worker.ts", "utf8")).toContain("languageRedirect(request) ?? withLanguage(request, withPageCache(")
  })
})
