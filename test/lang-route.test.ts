import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { languageRedirect, withLanguage } from "../lib/lang-route"
import { switchPath } from "../lib/site/i18n"

// The language rule of every Efolusi site: the stored choice, then the browser language, then the country,
// then English. English lives at `/`, Indonesian under /id, so only an Indonesian guess at `/` redirects.
const at = (path: string, headers: Record<string, string> = {}) => new Request(`https://zoyya.efolusi.com${path}`, { headers })
const page = (cache = "public, max-age=0, must-revalidate") =>
  new Response("<html></html>", { status: 200, headers: { "content-type": "text/html; charset=utf-8", "cache-control": cache } })

describe("the language of the home page", () => {
  it("1. follows the stored choice over the browser and the country", () => {
    const id = languageRedirect(at("/", { cookie: "lang=id", "accept-language": "en-US,en;q=0.9", "cf-ipcountry": "US" }))
    expect(id?.status).toBe(307)
    expect(id?.headers.get("location")).toBe("/id")
    expect(languageRedirect(at("/", { cookie: "theme=x; lang=en", "accept-language": "id-ID", "cf-ipcountry": "ID" }))).toBeNull()
  })

  it("2. follows the browser language when nothing is stored, over the country", () => {
    expect(languageRedirect(at("/", { "accept-language": "id-ID,id;q=0.9,en;q=0.8", "cf-ipcountry": "US" }))?.headers.get("location")).toBe("/id")
    // an English browser from Indonesia lands on English
    expect(languageRedirect(at("/", { "accept-language": "en-US,en;q=0.9", "cf-ipcountry": "ID" }))).toBeNull()
  })

  it("3. follows the country when the browser names no language of the site", () => {
    expect(languageRedirect(at("/", { "accept-language": "fr-FR,de;q=0.8", "cf-ipcountry": "ID" }))?.headers.get("location")).toBe("/id")
    expect(languageRedirect(at("/", { "cf-ipcountry": "ID" }))?.status).toBe(307)
  })

  it("4. is English when nothing names a language", () => {
    expect(languageRedirect(at("/"))).toBeNull()
    expect(languageRedirect(at("/", { "accept-language": "*", "cf-ipcountry": "US" }))).toBeNull()
  })

  it("keeps a guessed redirect out of every shared cache, and keeps the query", () => {
    const r = languageRedirect(at("/?ref=a", { "cf-ipcountry": "ID" }))
    expect(r?.status).toBe(307)
    expect(r?.headers.get("location")).toBe("/id?ref=a")
    expect(r?.headers.get("cache-control")).toBe("private, no-store")
    expect(r?.headers.get("vary")).toBe("Cookie, Accept-Language")
    expect(r?.headers.get("set-cookie")).toBeNull()
  })

  it("guesses only at the root: every other address names its own language", () => {
    for (const path of ["/pricing", "/docs/rules", "/id", "/id/pricing", "/healthz", "/english"]) expect(languageRedirect(at(path, { cookie: "lang=id", "cf-ipcountry": "ID" })), path).toBeNull()
  })
})

describe("the English addresses under /en", () => {
  it("lead to the page at the root with a 308 that stores English", () => {
    for (const [from, to] of [["/en", "/"], ["/en/", "/"], ["/en/pricing", "/pricing"], ["/en/docs/rules?x=1", "/docs/rules?x=1"], ["/en//example.com", "/example.com"], ["/en/\\example.com", "/example.com"], ["/en///x", "/x"]]) {
      const r = languageRedirect(at(from, { cookie: "lang=id" }))
      expect(r?.status, from).toBe(308)
      expect(r?.headers.get("location"), from).toBe(to)
      expect(r?.headers.get("set-cookie"), from).toBe("lang=en; Path=/; Max-Age=31536000; SameSite=Lax; Secure")
      expect(r?.headers.get("cache-control"), from).toBe("private, no-store")
    }
  })

  it("are where the switch to English goes; the switch to Indonesian is the page itself", () => {
    expect(switchPath("en", "/")).toBe("/en")
    expect(switchPath("en", "/pricing")).toBe("/en/pricing")
    expect(switchPath("id", "/id/pricing")).toBe("/id/pricing")
  })
})

describe("the stored choice", () => {
  it("is written when a page is read in a language the cookie does not name, and that answer is private", () => {
    const r = withLanguage(at("/id/pricing"), page())
    expect(r.headers.get("set-cookie")).toBe("lang=id; Path=/; Max-Age=31536000; SameSite=Lax; Secure")
    expect(r.headers.get("cache-control")).toBe("private, no-store")
    expect(withLanguage(at("/pricing", { cookie: "lang=id" }), page()).headers.get("set-cookie")).toContain("lang=en")
  })

  it("is not written when it already names the page's language, or when an English page is read with none", () => {
    for (const [path, cookie] of [["/id", "lang=id"], ["/pricing", "lang=en"], ["/pricing", ""]]) {
      const r = withLanguage(at(path, cookie ? { cookie } : {}), page())
      expect(r.headers.get("set-cookie"), path).toBeNull()
      expect(r.headers.get("cache-control"), path).toBe("public, max-age=0, must-revalidate")
    }
  })

  it("makes the root vary by cookie and browser language, and leaves files and errors alone", () => {
    expect(withLanguage(at("/"), page()).headers.get("vary")).toBe("Cookie, Accept-Language")
    const css = new Response("x", { headers: { "content-type": "text/css" } })
    expect(withLanguage(at("/id/x.css"), css)).toBe(css)
    const missing = new Response("x", { status: 404, headers: { "content-type": "text/html" } })
    expect(withLanguage(at("/id/nope"), missing)).toBe(missing)
  })

  it("is applied by the Worker in front of every page", () => {
    expect(readFileSync("worker.ts", "utf8")).toContain("languageRedirect(request) ?? withLanguage(request, withPageCache(")
  })
})
