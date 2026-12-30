import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { withPageCache } from "../lib/cache"
import { languageRedirect, missingPath, notFoundInLanguage } from "../lib/lang-route"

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
    expect(worker).toContain("const redirect = languageRedirect(request)\n    if (redirect) return redirect")
    expect(worker).toContain("return withPageCache(await notFoundInLanguage(request, response, (page) => handler.fetch(page, env, ctx)))")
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

describe("a page that is not there", () => {
  // Seen 2026-12-29: /id/does-not-exist-xyz answered the one 404 of both languages, English first, lang="en".
  const html = (body: string, status: number) => new Response(body, { status, headers: { "content-type": "text/html; charset=utf-8" } })
  // Each fetch answers a new Response: a body can be read once.
  const site = (pages: Record<string, () => Response>) => {
    const asked: string[] = []
    const fetchPage = async (request: Request) => {
      const path = new URL(request.url).pathname
      asked.push(path)
      return pages[path]?.() ?? html("none", 404)
    }
    return { asked, fetchPage }
  }
  const missing = { "/en/missing": () => html('<html lang="en">This page is not here</html>', 404), "/id/missing": () => html('<html lang="id">Halaman ini tidak ada</html>', 404) }

  it("answers a path under /id with the Indonesian 404, and one under /en with the English one, still as a 404", async () => {
    for (const [path, lang, words] of [
      ["/id/does-not-exist-xyz", "id", "Halaman ini tidak ada"],
      ["/id/docs/commands/nope", "id", "Halaman ini tidak ada"],
      ["/en/does-not-exist-xyz", "en", "This page is not here"],
    ] as const) {
      const { asked, fetchPage } = site(missing)
      const r = await notFoundInLanguage(at(path), html('<html lang="en">both</html>', 404), fetchPage)
      expect(r.status, path).toBe(404)
      expect(asked, path).toEqual([`/${lang}/missing`])
      expect(await r.text(), path).toBe(`<html lang="${lang}">${words}</html>`)
    }
  })

  it("leaves every other answer as it is: a page that is there, another path, the prefetch payload, the 404 page itself", async () => {
    const cases: [string, Response, string?][] = [
      ["/id/pricing", html("page", 200)],
      ["/nope", html("both", 404)],
      ["/english/x", html("both", 404)],
      ["/id/missing", html("id 404", 404)],
      ["/id/nope", new Response("payload", { status: 404, headers: { "content-type": "text/x-component" } })],
      ["/id/nope", html("both", 404), "POST"],
    ]
    for (const [path, answer, method] of cases) {
      const { asked, fetchPage } = site(missing)
      const r = await notFoundInLanguage(new Request(`https://zoyya.efolusi.com${path}`, { method: method ?? "GET" }), answer, fetchPage)
      expect(r, path).toBe(answer)
      expect(asked, path).toEqual([])
    }
  })

  it("answers the 404 page of each language itself with 404: the build records no status for it", async () => {
    // Next 16 records initialStatus 404 only for /_not-found; /en/missing and /id/missing leave the build as a 200.
    for (const path of ["/en/missing", "/id/missing"]) {
      const { asked, fetchPage } = site(missing)
      const r = await notFoundInLanguage(at(path), html(`<html>${path}</html>`, 200), fetchPage)
      expect(r.status, path).toBe(404)
      expect(await r.text(), path).toBe(`<html>${path}</html>`)
      expect(asked, path).toEqual([])
    }
  })

  it("names the 404 of each language by the first part of the path only", () => {
    expect(missingPath("/id")).toBe("/id/missing")
    expect(missingPath("/id/x/y")).toBe("/id/missing")
    expect(missingPath("/en/")).toBe("/en/missing")
    expect(missingPath("/idx")).toBeNull()
    expect(missingPath("/")).toBeNull()
  })
})
