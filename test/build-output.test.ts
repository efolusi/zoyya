import { execFileSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { CONTENT_SECURITY_POLICY as CSP, SECURITY_HEADERS } from "../next.config"
import { cssViolations, parsePolicy, violations } from "../lib/csp-test-support"
import { ALL_PATHS as SIX_PAGES, NOTICE } from "../lib/site/meta"
import { DOC_PATHS } from "../lib/docs/site"
import { THEME_SCRIPT } from "../lib/theme"
import { decode } from "../tools/markdown.mjs"
import { missingFromMarkdown } from "./site"

/**
 * Checks a real build, not the source: `pnpm run check:build` points ZOYYA_BUILD_DIR at the output of
 * `next build` (`.next`, the default) or of the Worker build (`.open-next`, after
 * `opennextjs-cloudflare build`). Without ZOYYA_BUILD_DIR these tests are skipped, because a plain
 * `pnpm test` runs before there is a build. CI sets it after its build, so there they do run; a
 * directory that is set and empty is a failure, not a skip.
 *
 * It answers three things the unit tests cannot: the headers of next.config.ts reached the build's
 * routes manifest; every page Next emitted (with the scripts and links Next adds) stays inside the
 * policy; and no page except /healthz is rendered on demand.
 */
const DIR = process.env.ZOYYA_BUILD_DIR

// The six pages and the pages below /docs (guides, commands, error codes), in both languages.
const ALL_PATHS = [...SIX_PAGES, ...DOC_PATHS]

// The 404 of each language, prerendered with status 404 at an address of its own (the Worker answers a path under
// /en or /id that is not a page with it, lib/lang-route.ts), and Next's one 404 for every other path.
const NOT_FOUND = ["/en/missing", "/id/missing"]
const PAGES = [...ALL_PATHS, ...NOT_FOUND, "/_not-found"]
const ROUTES = [...PAGES, "/_global-error", "/llms.txt", "/llms-full.txt", "/manifest.webmanifest", "/og/en.png", "/og/id.png", "/robots.txt", "/sitemap.xml"]
// The favicon set and the logo files, served from public/ as they are.
const PUBLIC_FILES = ["favicon.ico", "icon.svg", "apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "brand/zoyya-light.svg", "brand/zoyya-dark.svg", "brand/zoyya-small-light.svg", "brand/zoyya-small-dark.svg", "brand/zoyya-16-light.svg", "brand/zoyya-16-dark.svg"]
// The woff2 files of Meridian's three families (Figtree and JetBrains Mono, upright and italic, and Bricolage Grotesque).
const FONT_FILES = 5

describe.skipIf(!DIR)("the build output", () => {
  const dir = DIR ?? ""
  const worker = existsSync(join(dir, "server-functions"))
  const nextDir = worker ? join(dir, "server-functions/default/.next") : dir
  const json = (name: string) => JSON.parse(readFileSync(join(nextDir, name), "utf8"))

  const buildId = () => readFileSync(join(nextDir, "BUILD_ID"), "utf8").trim()
  const pageHtml = (route: string) => {
    const name = route === "/" ? "index" : route.slice(1)
    if (!worker) return readFileSync(join(dir, "server/app", `${name}.html`), "utf8")
    const file = workerPages().get(name)
    if (!file) throw new Error(`no cache file for ${route} under ${join(dir, "cache", buildId())}`)
    return (JSON.parse(readFileSync(file, "utf8")) as { html: string }).html
  }
  // OpenNext writes each page to route-cache/APP_PAGE/<hash>/$/<path>.cache; the page's path is the text
  // after "/$/" in meta.routeCache.key, not the folder it sits in.
  let pages: Map<string, string> | undefined
  const workerPages = () => {
    if (pages) return pages
    pages = new Map()
    const root = join(dir, "cache", buildId(), "route-cache", "APP_PAGE")
    for (const rel of readdirSync(root, { recursive: true, encoding: "utf8" })) {
      if (!rel.endsWith(".cache")) continue
      const file = join(root, rel)
      const key = (JSON.parse(readFileSync(file, "utf8")) as { meta?: { routeCache?: { key?: string } } }).meta?.routeCache?.key
      const at = key?.indexOf("/$/") ?? -1
      if (key && at >= 0) pages.set(key.slice(at + 3), file)
    }
    return pages
  }
  // Next 16 builds with Turbopack: stylesheets sit beside the scripts, under static/chunks.
  const chunksDir = worker ? join(dir, "assets/_next/static/chunks") : join(dir, "static/chunks")
  const cssFile = (href: string) => readFileSync(join(chunksDir, href.split("/").at(-1) ?? ""), "utf8")
  const mediaDir = worker ? join(dir, "assets/_next/static/media") : join(dir, "static/media")

  it("is a build that exists", () => {
    expect(existsSync(join(nextDir, "routes-manifest.json")), `no build in ${dir}`).toBe(true)
  })

  it("carries the security headers of next.config.ts on every path", () => {
    const rules = json("routes-manifest.json").headers as Array<{ source: string; headers: Array<{ key: string; value: string }> }>
    expect(rules).toHaveLength(1)
    expect(rules[0].source).toBe("/:path*")
    expect(rules[0].headers).toEqual(SECURITY_HEADERS)
    const header = (key: string) => rules[0].headers.find((h) => h.key === key)?.value
    // Read again from the build, not from the constant: what the Worker will send.
    const policy = parsePolicy(header("Content-Security-Policy") ?? "")
    expect(policy.get("default-src")).toEqual(["'self'"])
    expect(policy.get("style-src")).toEqual(["'self'"])
    expect(policy.get("script-src-attr")).toEqual(["'none'"])
    expect(policy.get("frame-ancestors")).toEqual(["'none'"])
    expect(header("Content-Security-Policy")).not.toMatch(/unsafe-eval|\*/)
    expect(header("Strict-Transport-Security")).toBe("max-age=31536000; includeSubDomains")
    expect(header("X-Content-Type-Options")).toBe("nosniff")
    expect(header("X-Frame-Options")).toBe("DENY")
  })

  it("prerenders every page and file route, and renders only /healthz on demand", () => {
    const prerender = json("prerender-manifest.json")
    expect(Object.keys(prerender.routes).sort()).toEqual([...ROUTES].sort())
    // The command and guide pages are two dynamic routes per language whose every slug is prerendered: any other is a 404.
    const dynamic = prerender.dynamicRoutes as Record<string, { fallback: unknown }>
    expect(Object.keys(dynamic).sort()).toEqual(["/en/docs/commands/[slug]", "/en/docs/guides/[slug]", "/id/docs/commands/[slug]", "/id/docs/guides/[slug]"])
    for (const route of Object.values(dynamic)) expect(route.fallback).toBe(false)
    const appRoutes = Object.values(json("app-path-routes-manifest.json")) as string[]
    expect(appRoutes.filter((route) => !(route in prerender.routes) && !(route in dynamic)).sort()).toEqual(["/healthz"])
    // Next records initialStatus 404 for /_not-found only (build/index.ts). The 404 of each language is an ordinary
    // prerendered page, which the Worker answers with 404 (lib/lang-route.ts, test/lang-route.test.ts).
    expect(prerender.routes["/_not-found"]?.initialStatus).toBe(404)
    for (const route of NOT_FOUND) expect(prerender.routes[route], route).toBeDefined()
  })

  it("ships the favicon set and the logo files as they are in public/", () => {
    const publicDir = worker ? join(dir, "assets") : join(nextDir, "..", "public")
    for (const file of PUBLIC_FILES) expect(readFileSync(join(publicDir, file)).equals(readFileSync(join("public", file))), file).toBe(true)
  })

  it.each(ALL_PATHS)("%s carries one JSON-LD block that parses, with the records its kind of page takes", (route) => {
    const blocks = [...pageHtml(route).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1])
    expect(blocks).toHaveLength(1)
    const data = JSON.parse(blocks[0]) as { "@context": string; "@graph": Record<string, unknown>[] }
    expect(data["@context"]).toBe("https://schema.org")
    const types = data["@graph"].map((n) => n["@type"])
    const kind =
      route === "/en" || route === "/id"
        ? ["Organization", "WebSite", "SoftwareApplication", "Person"]
        : route.endsWith("/docs") || route.includes("/docs/")
          ? ["BreadcrumbList", "TechArticle", "Person"]
          : ["BreadcrumbList"]
    expect(types).toEqual(kind)
    // Home and docs point to the one company record of efolusi.com by its @id.
    if (kind.length === 4) expect(blocks[0]).toContain('"@id":"https://efolusi.com/#organization"')
    // The docs describe the open command line: its holder, in person, is author, copyright holder and publisher.
    if (route.includes("/docs")) {
      expect(blocks[0]).toContain('"publisher":{"@id":"https://efolusi.com/#holder"}')
      expect(blocks[0]).not.toContain("#organization")
    }
  })

  it.each(ALL_PATHS)("%s has its Markdown copy in the assets of the Worker, with the title of the page", (route) => {
    // tools/markdown.mjs writes the copies in the Worker build only; `next build` alone has none.
    if (!worker) return
    const text = readFileSync(join(dir, "assets", `${route.slice(1)}.md`), "utf8")
    const title = decode(/<title>([^<]*)<\/title>/.exec(pageHtml(route))![1])
    expect(text.startsWith(`---\ntitle: ${JSON.stringify(title)}\ndescription: "`)).toBe(true)
    expect(text).toMatch(/\n---\n\n# \S/)
    expect(text.length).toBeGreaterThan(300)
    // Every text of the built page is in the copy, in its order: a part the tool drops is named here.
    expect(missingFromMarkdown(pageHtml(route), text)).toEqual([])
  })

  it("dates every page of the sitemap when the build had the history to read it", () => {
    if (worker) return
    const body = readFileSync(join(dir, "server/app/sitemap.xml.body"), "utf8")
    const urls = body.split("<url>").slice(1)
    expect(urls).toHaveLength(ALL_PATHS.length)
    const shallow = execFileSync("git", ["rev-parse", "--is-shallow-repository"], { encoding: "utf8" }).trim() === "true"
    for (const url of urls) expect(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(url), url).toBe(!shallow)
  })

  it.each(PAGES)("%s needs nothing the policy forbids, with what Next added to it", (route) => {
    const html = pageHtml(route)
    expect(html.length).toBeGreaterThan(500)
    expect(violations(html, CSP)).toEqual([])
  })

  it.each([...PAGES, "/_global-error"])("%s has inline scripts that are Next's page data or the theme script, and nothing else", (route) => {
    // This is what 'unsafe-inline' in script-src is for. Another kind of inline script
    // (a tag, a tracker) would be new and needs a decision, so it fails here.
    const scripts = [...pageHtml(route).matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
    expect(scripts.length).toBeGreaterThan(0)
    for (const body of scripts) {
      if (body === THEME_SCRIPT) continue
      expect(body.slice(0, 60)).toMatch(/^\(?self\.__next_f(=self\.__next_f\|\|\[\]\))?\.push\(/)
    }
  })

  it.each(ALL_PATHS)("%s has the theme script, once, before anything else in the body", (route) => {
    const html = pageHtml(route)
    expect(html.split(THEME_SCRIPT)).toHaveLength(2)
    expect(html.indexOf(THEME_SCRIPT)).toBeLessThan(html.indexOf("ef-skip"))
  })

  it("has no style attribute and no <style> element in any page", () => {
    for (const route of PAGES) {
      const html = pageHtml(route)
      expect(html, route).not.toMatch(/<[a-z][^>]*\sstyle="/)
      expect(html, route).not.toMatch(/<style\b/)
    }
  })

  it.each(NOT_FOUND)("%s is the 404 of its language, in that language only", (route) => {
    const lang = route.slice(1, 3) as "en" | "id"
    const html = pageHtml(route)
    expect(html).toMatch(new RegExp(`<html lang="${lang}"[ >]`))
    expect(html).toContain(NOTICE[lang].notFound.title)
    expect(html).not.toContain(NOTICE[lang === "en" ? "id" : "en"].notFound.title)
    expect(html).toMatch(/<meta name="robots" content="noindex"/)
  })

  it.each(ALL_PATHS)("%s names the commit it was built from, for the check after a deploy", (route) => {
    expect(pageHtml(route)).toMatch(/<meta name="release" content="([0-9a-f]{40}|dev)"\/?>/)
  })

  // /_global-error is Next's own shell for a failure of the root layout. Next writes it into every
  // build, with or without app/global-error.tsx, with inline styles of its own that this policy
  // refuses; the Worker serves it at that path (200, read on a local Worker). The text stays readable
  // without its styles, and the error screen of the site (app/global-error.tsx) takes over on the
  // client, with its rules in a linked file because the policy refuses an inline <style>. This pins
  // the exception to exactly what it is, so a new kind of violation in the shell fails here.
  it("knows the one page it cannot make fit the policy, and what is wrong with it", () => {
    expect(violations(pageHtml("/_global-error"), CSP)).toEqual(["style-src: inline <style>", "style-src-attr: a style attribute"])
  })

  it("has the rules of the error screen of the root layout in a stylesheet that the shell preloads", () => {
    const hrefs = [...pageHtml("/_global-error").matchAll(/<link rel="preload" href="(\/_next\/static\/chunks\/[^"]+\.css)" as="style"/g)].map((m) => m[1])
    expect(hrefs.length).toBeGreaterThan(0)
    expect(hrefs.some((href) => cssFile(href).includes(".ge-main")), "no preloaded stylesheet holds .ge-main").toBe(true)
  })

  it("has stylesheets that load only fonts of the site, from the site", () => {
    const files = readdirSync(chunksDir).filter((f) => f.endsWith(".css"))
    expect(files.length).toBeGreaterThan(0)
    const urls: string[] = []
    for (const file of files) {
      const css = readFileSync(join(chunksDir, file), "utf8")
      expect(cssViolations(css, CSP, file)).toEqual([])
      urls.push(...[...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1]))
    }
    expect(urls.length).toBeGreaterThan(0)
    // Turbopack writes the address relative to the stylesheet, which sits in /_next/static/chunks.
    for (const url of urls) expect(url).toMatch(/^(\.\.\/media|\/_next\/static\/media)\/[\w.-]+\.woff2$/)
    expect(readdirSync(mediaDir).filter((f) => f.endsWith(".woff2"))).toHaveLength(FONT_FILES)
    expect(new Set(urls).size).toBe(FONT_FILES)
  })
})
