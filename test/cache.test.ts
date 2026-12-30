import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { PAGE_CACHE_CONTROL, withPageCache } from "../lib/cache"

// Next marks a prerendered page `s-maxage=31536000` and OpenNext adds `stale-while-revalidate`, so a shared
// cache between the visitor and the Worker could keep the old page after a deploy. The Worker answers every
// page with a rule that keeps no copy (lib/cache.ts); the deploy workflow checks it from outside
// (tools/check-deploy.mjs). An old page in the first seconds after a deploy is not a cache: it is the
// version before, still answering in some locations (version skew, test/check-deploy.test.ts).
describe("the cache rule of a page", () => {
  const response = (type: string, cache = "s-maxage=31536000, stale-while-revalidate=2592000") =>
    new Response("x", { status: 200, headers: { "content-type": type, "cache-control": cache, "x-other": "kept" } })

  it("keeps no copy of a page or of its RSC payload in any cache", () => {
    for (const type of ["text/html; charset=utf-8", "text/x-component"]) {
      const out = withPageCache(response(type))
      expect(out.headers.get("cache-control")).toBe(PAGE_CACHE_CONTROL)
      expect(out.headers.get("x-other")).toBe("kept")
      expect(out.status).toBe(200)
    }
    expect(PAGE_CACHE_CONTROL).toBe("public, max-age=0, must-revalidate")
    expect(PAGE_CACHE_CONTROL).not.toMatch(/s-maxage|stale-while-revalidate/)
  })

  it("leaves the rule of every other file as it is: the hashed static files keep theirs", () => {
    for (const type of ["text/css", "application/javascript", "image/svg+xml", "font/woff2", "application/json"]) {
      const original = response(type, "public, max-age=31536000, immutable")
      expect(withPageCache(original)).toBe(original)
    }
  })

  it("is the Worker wrangler runs: worker.ts wraps OpenNext's and wrangler.jsonc names it", () => {
    expect(readFileSync("wrangler.jsonc", "utf8")).toMatch(/"main":\s*"worker\.ts"/)
    const worker = readFileSync("worker.ts", "utf8")
    expect(worker).toContain('import handler from "./.open-next/worker.js"')
    expect(worker).toContain("const response = await handler.fetch(request, env, ctx)")
    expect(worker).toContain("return withPageCache(await notFoundInLanguage(request, response, (page) => handler.fetch(page, env, ctx)))")
  })
})
