#!/usr/bin/env node
// The check after a deploy (.github/workflows/deploy.yml): the site serves the release that was just
// deployed, every page is the page of that release, and every page leaves with the page cache rule of
// lib/cache.ts, so no cache between the visitor and the Worker keeps the old page.
//
//   node tools/check-deploy.mjs <site> <commit>
//
// First /healthz must name the commit. Then each page is read until it carries
// <meta name="release" content="<commit>">, at most `tries` times. A new deployment takes up to a few seconds
// to reach every Cloudflare location, and until then a request may still be answered by the version before,
// also at 100% of traffic (developers.cloudflare.com/workers/versions-and-deployments/version-skew/). So one
// /healthz that names the commit does not make the next page new: on 2026-12-22 /healthz was new and the next
// request to / was the old version's page. Every answer of one version is of that version (the commit is
// inlined at build time and a version reads only its own static assets), so each page is waited for on its
// own. A page that stays old for the whole wait (a cache keeping it) still fails.
import { pathToFileURL } from "node:url"

export const PAGES = ["/", "/id", "/pricing", "/docs"]
export const PAGE_CACHE_RULE = /^public, max-age=0, must-revalidate/i

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Checks the deploy of `sha` on `site`. Throws an Error that names the first thing that is wrong.
 * @param {{ site: string, sha: string, tries?: number, intervalMs?: number, log?: (line: string) => void }} options
 */
export async function checkDeploy({ site, sha, tries = 30, intervalMs = 5000, log = console.log }) {
  for (let i = 1; ; i++) {
    const body = await fetch(`${site}/healthz`, { signal: AbortSignal.timeout(20000) }).then((r) => r.text(), () => "")
    if (body.includes(`"release":"${sha}"`)) break
    if (i === tries) throw new Error(`/healthz never named ${sha}`)
    await sleep(intervalMs)
  }
  for (const path of PAGES) {
    let response
    for (let i = 1; ; i++) {
      response = await fetch(`${site}${path}`, { signal: AbortSignal.timeout(20000) })
      if (!response.ok) throw new Error(`${path} answered ${response.status}`)
      const html = await response.text()
      if (html.includes(`<meta name="release" content="${sha}"`)) break
      if (i === tries) throw new Error(`${path} is not the page of ${sha}`)
      log(`${path} is still the page of the version before (try ${i} of ${tries})`)
      await sleep(intervalMs)
    }
    const rule = response.headers.get("cache-control") ?? ""
    if (!PAGE_CACHE_RULE.test(rule)) throw new Error(`${path} lacks the page cache rule: cache-control: ${rule}`)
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
