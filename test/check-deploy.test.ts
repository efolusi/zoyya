import { createServer, type Server } from "node:http"
import { type AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { CACHED, checkDeploy, INTERVAL_MS, PAGES, TRIES } from "../tools/check-deploy.mjs"

// The check after a deploy, run against a stand-in for the site. A Workers deployment takes up to a few
// seconds to reach every Cloudflare location, and until then a request may still be answered by the version
// before (developers.cloudflare.com/workers/versions-and-deployments/version-skew/), also at 100% of
// traffic. That is what made the deploy of v0.2.0 fail: /healthz already named the new commit, and the next
// request to / was answered by the old version. Every page of one version is of that version: the release
// is inlined at build time and a version reads only its own static assets.
const OLD = "1111111111111111111111111111111111111111"
const NEW = "2222222222222222222222222222222222222222"
const RULE = "public, max-age=0, must-revalidate"

/** One answer of the stand-in: a version's page, an error status, or a dropped connection. */
type Answer = { sha: string; cacheControl?: string; status?: number; cfCacheStatus?: string; setCookie?: string } | "drop"
/** Which answer the n-th request (counted from 1) for `path` gets. */
type Route = (path: string, n: number) => Answer

let server: Server | undefined
let seenCookies: string[] = []
afterEach(() => {
  server?.close()
  seenCookies = []
})

async function site(route: Route): Promise<string> {
  const seen = new Map<string, number>()
  server = createServer((request, response) => {
    const path = request.url ?? "/"
    const n = (seen.get(path) ?? 0) + 1
    seen.set(path, n)
    const answer = route(path, n)
    if (answer === "drop") {
      request.socket.destroy()
      return
    }
    const status = answer.status ?? 200
    if (path === "/healthz") {
      response.writeHead(status, { "content-type": "application/json", "cache-control": "no-store" })
      response.end(JSON.stringify({ ok: true, release: answer.sha }))
      return
    }
    const headers: Record<string, string> = { "content-type": "text/html; charset=utf-8", "cache-control": answer.cacheControl ?? RULE }
    if (answer.cfCacheStatus) headers["cf-cache-status"] = answer.cfCacheStatus
    if (answer.setCookie) headers["set-cookie"] = answer.setCookie
    seenCookies.push(request.headers.cookie ?? "")
    response.writeHead(status, headers)
    response.end(`<!DOCTYPE html><html><head><meta name="release" content="${answer.sha}"/></head><body>${path}</body></html>`)
  })
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve))
  return `http://127.0.0.1:${(server!.address() as AddressInfo).port}`
}

const noWait = async () => {}
const run = async (route: Route) => {
  const lines: string[] = []
  await checkDeploy({ site: await site(route), sha: NEW, tries: 5, sleep: noWait, log: (line) => lines.push(line) })
  return lines
}
const newPage = { sha: NEW }

describe("the check after a deploy", () => {
  it("passes when the first request of a page still reaches the version before, and the next one the new", async () => {
    // As on 2026-12-22: /healthz is new at once, the first request of / is answered by the old version.
    const lines = await run((path, n) => (path === "/en" && n === 1 ? { sha: OLD } : newPage))
    expect(lines).toEqual([
      "/en is still the page of the version before (try 1 of 5)",
      ...PAGES.map((path) => `${path} is the page of ${NEW}`),
    ])
  })

  it("passes when the new version reaches each page at a different moment", async () => {
    const lines = await run((path, n) => (path !== "/healthz" && n <= 3 ? { sha: OLD } : newPage))
    expect(lines.filter((line) => line.endsWith(`is the page of ${NEW}`))).toHaveLength(PAGES.length)
    expect(lines.filter((line) => line.includes("still the page of the version before"))).toHaveLength(3 * PAGES.length)
  })

  it("tries a dropped connection again, and names the path and the error when it never answers", async () => {
    const lines = await run((path, n) => (path === "/id" && n === 1 ? "drop" : newPage))
    expect(lines[1]).toMatch(/^\/id failed: fetch failed \(.+\) \(try 1 of 5\)$/)
    expect(lines.filter((_, i) => i !== 1)).toEqual(PAGES.map((path) => `${path} is the page of ${NEW}`))
    await expect(run((path) => (path === "/id" ? "drop" : newPage))).rejects.toThrow(
      new RegExp(`^/id is not the page of ${NEW} after 5 tries; last try: /id failed: fetch failed \\(.+\\)$`),
    )
  })

  it("names the error of /healthz when it never answers", async () => {
    await expect(run((path) => (path === "/healthz" ? "drop" : newPage))).rejects.toThrow(
      new RegExp(`^/healthz never named ${NEW} after 5 tries; last try: /healthz failed: fetch failed \\(.+\\)$`),
    )
    await expect(run(() => ({ sha: OLD }))).rejects.toThrow(
      `/healthz never named ${NEW} after 5 tries; last try: /healthz answered {"ok":true,"release":"${OLD}"}`,
    )
  })

  it("waits for /healthz to answer well, not only to name the commit", async () => {
    await expect(run((path) => (path === "/healthz" ? { sha: NEW, status: 503 } : newPage))).rejects.toThrow(
      `/healthz never named ${NEW} after 5 tries; last try: /healthz answered 503`,
    )
  })

  it("tries an error answer again, and fails a page that keeps answering one", async () => {
    // The version before may not have a page that is new in this release (404), or answer 5xx for a moment.
    const lines = await run((path, n) => (path === "/en/pricing" && n <= 2 ? { sha: OLD, status: n === 1 ? 404 : 503 } : newPage))
    expect(lines.slice(0, 4)).toEqual([`/en is the page of ${NEW}`, `/id is the page of ${NEW}`, "/en/pricing answered 404 (try 1 of 5)", "/en/pricing answered 503 (try 2 of 5)"])
    await expect(run((path) => (path === "/en/docs" ? { sha: NEW, status: 500 } : newPage))).rejects.toThrow(
      `/en/docs is not the page of ${NEW} after 5 tries; last try: /en/docs answered 500`,
    )
  })

  it("fails when a page stays the old one", async () => {
    await expect(run((path) => (path === "/en/docs" ? { sha: OLD } : newPage))).rejects.toThrow(
      `/en/docs is not the page of ${NEW} after 5 tries; last try: /en/docs is still the page of the version before`,
    )
    await expect(run((path) => (path === "/en" ? { sha: OLD } : newPage))).rejects.toThrow(`/en is not the page of ${NEW}`)
  })

  it("fails a page whose answer carries Set-Cookie, and reads each page as a reader with no stored choice", async () => {
    await expect(run((path) => (path === "/id" ? { sha: NEW, setCookie: "lang=id; Path=/" } : newPage))).rejects.toThrow("/id carries Set-Cookie: lang=id; Path=/")
    seenCookies = []
    await run(() => newPage)
    expect(seenCookies.length).toBeGreaterThan(0)
    expect(seenCookies.every((cookie) => cookie === "")).toBe(true)
  })

  it("fails at once when a page passed through a Cloudflare cache, old or new", async () => {
    for (const status of CACHED) {
      for (const sha of [OLD, NEW]) {
        const lines: string[] = []
        const route: Route = (path) => (path === "/id" ? { sha, cfCacheStatus: status.toLowerCase() } : newPage)
        await expect(checkDeploy({ site: await site(route), sha: NEW, tries: 5, sleep: noWait, log: (line) => lines.push(line) })).rejects.toThrow(
          `/id passed through a Cloudflare cache: cf-cache-status: ${status}`,
        )
        expect(lines).toEqual([`/en is the page of ${NEW}`])
        server?.close()
      }
    }
    expect(CACHED).toEqual(["HIT", "STALE", "UPDATING", "REVALIDATED", "MISS", "EXPIRED"])
    // An answer the Worker made (no cache, or one that passed it by) is fine.
    for (const status of ["DYNAMIC", "BYPASS"]) {
      await expect(run((path) => (path === "/id" ? { sha: NEW, cfCacheStatus: status } : newPage))).resolves.toHaveLength(PAGES.length)
      server?.close()
    }
  })

  it("fails when a new page leaves without the page cache rule", async () => {
    const yearLong = "s-maxage=31536000, stale-while-revalidate=2592000"
    await expect(run((path) => (path === "/id" ? { sha: NEW, cacheControl: yearLong } : newPage))).rejects.toThrow(
      `/id lacks the page cache rule: cache-control: ${yearLong}`,
    )
  })

  it("waits 30 tries, 5 s apart, when the workflow gives no other values", async () => {
    expect([TRIES, INTERVAL_MS]).toEqual([30, 5000])
    const sleeps: number[] = []
    const always = await site(() => ({ sha: OLD }))
    await expect(checkDeploy({ site: always, sha: NEW, sleep: async (ms: number) => void sleeps.push(ms), log: () => {} })).rejects.toThrow(
      `/healthz never named ${NEW} after 30 tries`,
    )
    expect(sleeps).toEqual(Array(29).fill(5000))
  })

  it("checks the home page in both languages, pricing and the docs, at their fixed addresses", () => {
    expect(PAGES).toEqual(["/en", "/id", "/en/pricing", "/en/docs"])
  })
})
