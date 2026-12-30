#!/usr/bin/env node
// The check after a deploy (.github/workflows/deploy.yml): the site serves the release that was just
// deployed, every page is the page of that release, every page leaves with the page cache rule of
// lib/cache.ts, and no Cloudflare cache answered it, so no cache between the visitor and the Worker keeps
// the old page.
//
//   node tools/check-deploy.mjs <site> <commit>
//
// First /healthz must name the commit. Then each page is read until it carries
// <meta name="release" content="<commit>">, at most TRIES times, INTERVAL_MS apart. A new deployment takes up
// to a few seconds to reach every Cloudflare location, and until then a request may still be answered by the
// version before, also at 100% of traffic (developers.cloudflare.com/workers/versions-and-deployments/version-skew/).
// So one /healthz that names the commit does not make the next page new: on 2026-12-22 /healthz was new and
// the next request to the home page was the old version's page. Every answer of one version is of that version (the
// commit is inlined at build time and a version reads only its own static assets), so each page is waited
// for on its own. An error answer or a failed request (reset, DNS, timeout) is tried again within the same
// wait: the version before may not have a page that is new in this release. A page that stays old for the
// whole wait still fails, and a page a Cloudflare cache answered fails at once.
import { pathToFileURL } from "node:url"

export const PAGES = ["/en", "/id", "/en/pricing", "/en/docs"]
export const PAGE_CACHE_RULE = /^public, max-age=0, must-revalidate/i
/**
 * Cf-Cache-Status values that mean a Cloudflare cache stands in front of the Worker: it answered, or it looked for a
 * copy, found none (MISS) or an old one (EXPIRED), and may keep this answer for the next reader.
 */
export const CACHED = ["HIT", "STALE", "UPDATING", "REVALIDATED", "MISS", "EXPIRED"]
/** 30 tries, 5 s apart: about 2.5 minutes per address, far more than the few seconds a deployment takes. */
export const TRIES = 30
export const INTERVAL_MS = 5000
const REQUEST_TIMEOUT_MS = 20000

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** The reason a request failed, with the code of its cause when there is one (ECONNRESET, ENOTFOUND, ...). */
function reasonOf(error) {
  const cause = error?.cause?.code ?? error?.cause?.message
  return `failed: ${error?.message ?? error}${cause ? ` (${cause})` : ""}`
}

/**
 * Reads `path` until `judge` finds nothing wrong with the answer, and returns that answer. `judge` returns
 * what is wrong as a phrase that follows the path, or throws when one more try cannot help.
 */
async function readUntil({ site, path, tries, intervalMs, sleep, log, failure, judge }) {
  for (let i = 1; ; i++) {
    let problem
    try {
      const response = await fetch(`${site}${path}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
      const body = await response.text()
      problem = judge(response, body)
      if (!problem) return response
    } catch (error) {
      if (error instanceof FinalError) throw error
      problem = reasonOf(error)
    }
    if (i === tries) throw new Error(`${failure} after ${tries} ${tries === 1 ? "try" : "tries"}; last try: ${path} ${problem}`)
    log(`${path} ${problem} (try ${i} of ${tries})`)
    await sleep(intervalMs)
  }
}

class FinalError extends Error {}

/**
 * Checks the deploy of `sha` on `site`. Throws an Error that names the first thing that is wrong.
 * @param {{ site: string, sha: string, tries?: number, intervalMs?: number, sleep?: (ms: number) => Promise<unknown>, log?: (line: string) => void }} options
 */
export async function checkDeploy({ site, sha, tries = TRIES, intervalMs = INTERVAL_MS, sleep = wait, log = console.log }) {
  const common = { site, tries, intervalMs, sleep, log }
  await readUntil({
    ...common,
    path: "/healthz",
    failure: `/healthz never named ${sha}`,
    judge: (response, body) => {
      if (!response.ok) return `answered ${response.status}`
      if (!body.includes(`"release":"${sha}"`)) return `answered ${body.slice(0, 120)}`
    },
  })
  for (const path of PAGES) {
    const response = await readUntil({
      ...common,
      path,
      failure: `${path} is not the page of ${sha}`,
      judge: (response, html) => {
        const cached = (response.headers.get("cf-cache-status") ?? "").toUpperCase()
        if (CACHED.includes(cached)) throw new FinalError(`${path} passed through a Cloudflare cache: cf-cache-status: ${cached}`)
        if (!response.ok) return `answered ${response.status}`
        if (!html.includes(`<meta name="release" content="${sha}"`)) return "is still the page of the version before"
      },
    })
    const rule = response.headers.get("cache-control") ?? ""
    if (!PAGE_CACHE_RULE.test(rule)) throw new Error(`${path} lacks the page cache rule: cache-control: ${rule}`)
    // A page is one answer for everyone: the reader's language is stored by the page's own script (lib/lang-route.ts).
    const cookie = response.headers.get("set-cookie")
    if (cookie) throw new Error(`${path} carries Set-Cookie: ${cookie}`)
    log(`${path} is the page of ${sha}`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [site, sha] = process.argv.slice(2)
  if (!site || !/^[0-9a-f]{40}$/.test(sha ?? "")) {
    console.error("usage: node tools/check-deploy.mjs <site> <40-character commit>")
    process.exit(2)
  }
  checkDeploy({ site, sha }).catch((error) => {
    console.error(error.message)
    process.exit(1)
  })
}
