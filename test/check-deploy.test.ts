import { createServer, type Server } from "node:http"
import { type AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { checkDeploy, PAGES } from "../tools/check-deploy.mjs"

// The check after a deploy, run against a stand-in for the site. A Workers deployment takes up to a few
// seconds to reach every Cloudflare location, and until then a request may still be answered by the version
// before (developers.cloudflare.com/workers/versions-and-deployments/version-skew/), also at 100% of
// traffic. That is what made the deploy of v0.2.0 fail: /healthz already named the new commit, and the next
// request to / was answered by the old version. Every page of one version is of that version: the release
// is inlined at build time and a version reads only its own static assets.
const OLD = "1111111111111111111111111111111111111111"
const NEW = "2222222222222222222222222222222222222222"
const RULE = "public, max-age=0, must-revalidate"

type Version = { sha: string; cacheControl?: string }
/** Which version answers the n-th request (counted from 1) for `path`. */
type Route = (path: string, n: number) => Version

let server: Server | undefined
afterEach(() => server?.close())

async function site(route: Route): Promise<string> {
  const seen = new Map<string, number>()
  server = createServer((request, response) => {
    const path = request.url ?? "/"
    const n = (seen.get(path) ?? 0) + 1
    seen.set(path, n)
    const version = route(path, n)
    if (path === "/healthz") {
      response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" })
      response.end(JSON.stringify({ ok: true, release: version.sha }))
      return
    }
    response.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": version.cacheControl ?? RULE })
    response.end(`<!DOCTYPE html><html><head><meta name="release" content="${version.sha}"/></head><body>${path}</body></html>`)
  })
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve))
  return `http://127.0.0.1:${(server!.address() as AddressInfo).port}`
}

const run = async (route: Route) => {
  const lines: string[] = []
  await checkDeploy({ site: await site(route), sha: NEW, tries: 5, intervalMs: 1, log: (line) => lines.push(line) })
  return lines
}

describe("the check after a deploy", () => {
  it("passes when the first request of a page still reaches the version before, and the next one the new", async () => {
    // As on 2026-12-22: /healthz is new at once, the first request of / is answered by the old version.
    const lines = await run((path, n) => (path === "/" && n === 1 ? { sha: OLD } : { sha: NEW }))
    expect(lines).toEqual([
      "/ is still the page of the version before (try 1 of 5)",
      ...PAGES.map((path) => `${path} is the page of ${NEW}`),
    ])
  })

  it("passes when the new version reaches each page at a different moment", async () => {
    const lines = await run((path, n) => (path !== "/healthz" && n <= 3 ? { sha: OLD } : { sha: NEW }))
    expect(lines.filter((line) => line.endsWith(`is the page of ${NEW}`))).toHaveLength(PAGES.length)
    expect(lines.filter((line) => line.includes("still the page of the version before"))).toHaveLength(3 * PAGES.length)
  })

  it("fails when a page stays the old one: a cache that keeps it is still caught", async () => {
    await expect(run((path) => (path === "/docs" ? { sha: OLD } : { sha: NEW }))).rejects.toThrow(`/docs is not the page of ${NEW}`)
    await expect(run((path) => (path === "/" ? { sha: OLD } : { sha: NEW }))).rejects.toThrow(`/ is not the page of ${NEW}`)
  })

  it("fails when a new page leaves without the page cache rule", async () => {
    const yearLong = "s-maxage=31536000, stale-while-revalidate=2592000"
    await expect(run((path) => (path === "/id" ? { sha: NEW, cacheControl: yearLong } : { sha: NEW }))).rejects.toThrow(
      `/id lacks the page cache rule: cache-control: ${yearLong}`,
    )
  })

  it("fails when /healthz never names the commit", async () => {
    await expect(run(() => ({ sha: OLD }))).rejects.toThrow(`/healthz never named ${NEW}`)
  })

  it("checks the four pages the workflow always checked", () => {
    expect(PAGES).toEqual(["/", "/id", "/pricing", "/docs"])
  })
})
