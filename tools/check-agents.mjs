#!/usr/bin/env node
// Asks a running Worker what an AI agent asks, by the agent readiness standard of every Efolusi site: robots.txt with
// the named crawlers and the one Content-Signal, the sitemap, the Link header and `Vary: Accept` of every page, its
// Markdown to `Accept: text/markdown` and at its .md address, llms.txt, llms-full.txt and the version in the JSON-LD.
// CI runs it against the built Worker (opennextjs-cloudflare preview); it reads a live site the same way.
//
//   node tools/check-agents.mjs <site>
import { pathToFileURL } from "node:url"

const SIGNAL = "Content-Signal: search=yes, ai-input=yes, ai-train=yes"
/** `*` and the 16 crawlers the standard names. */
const CRAWLERS = 17
const REQUEST_TIMEOUT_MS = 20000

/**
 * Every fault of the site, each as one line that starts with its path; empty when all is well.
 * @param {string} site
 * @returns {Promise<{ pages: string[], faults: string[] }>}
 */
export async function checkAgents(site) {
  const faults = []
  const expect = (ok, path, what) => {
    if (!ok) faults.push(`${path} ${what}`)
  }
  const get = async (path, accept = "*/*") => {
    const response = await fetch(`${site}${path}`, { headers: { accept }, redirect: "manual", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
    const header = (name) => response.headers.get(name) ?? ""
    const varies = header("vary").split(",").some((v) => v.trim().toLowerCase() === "accept")
    return { status: response.status, type: header("content-type"), link: header("link"), location: header("location"), varies, body: await response.text() }
  }
  const linkOf = (page) => `</llms.txt>; rel="describedby"; type="text/plain", <${page}.md>; rel="alternate"; type="text/markdown"`
  const isText = (r) => r.status === 200 && r.type.startsWith("text/plain")
  const isMarkdown = (r) => r.status === 200 && r.type.toLowerCase() === "text/markdown; charset=utf-8"

  const robots = await get("/robots.txt")
  const lines = robots.body.split("\n")
  expect(isText(robots), "/robots.txt", `answered ${robots.status} ${robots.type}`)
  expect(lines.filter((l) => l.startsWith("User-agent: ")).length >= CRAWLERS, "/robots.txt", `names fewer than ${CRAWLERS} crawlers`)
  expect(lines.filter((l) => l === SIGNAL).length === lines.filter((l) => l.startsWith("User-agent: ")).length, "/robots.txt", `lacks "${SIGNAL}" for a crawler`)
  expect(/^Sitemap: https:\/\/\S+\/sitemap\.xml$/m.test(robots.body), "/robots.txt", "names no sitemap")

  const sitemap = await get("/sitemap.xml")
  const pages = [...sitemap.body.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
  expect(sitemap.status === 200 && pages.length > 0, "/sitemap.xml", "lists no page")

  for (const page of pages) {
    const html = await get(page, "text/html,application/xhtml+xml,*/*;q=0.8")
    expect(html.status === 200 && html.type.startsWith("text/html"), page, `answered a browser ${html.status} ${html.type}`)
    expect(html.varies, page, "does not vary by Accept")
    expect(html.link === linkOf(page), page, `has the Link header "${html.link}"`)
    const asked = await get(page, "text/markdown")
    expect(isMarkdown(asked), page, `answered an agent ${asked.status} ${asked.type}`)
    expect(asked.varies, page, "does not vary by Accept as Markdown")
    expect(/^---\ntitle: ".+"\ndescription: ".+"\n---\n\n# \S/.test(asked.body), page, "has no title, description and heading as Markdown")
    const file = await get(`${page}.md`)
    expect(isMarkdown(file), `${page}.md`, `answered ${file.status} ${file.type}`)
    expect(file.body === asked.body, `${page}.md`, "is not the Markdown the page answers")
  }

  const llms = await get("/llms.txt")
  const linked = [...llms.body.matchAll(/\]\(https:\/\/[^/)]+(\/[^)]*)\.md\)/g)].map((m) => m[1])
  expect(isText(llms) && llms.body.startsWith("# Zoyya\n\n> "), "/llms.txt", "does not start with the name and the summary")
  expect([...linked].sort().join() === [...pages].sort().join(), "/llms.txt", "does not link the Markdown copy of every page of the sitemap, and no other")
  const full = await get("/llms-full.txt")
  expect(isText(full) && full.body.startsWith(llms.body), "/llms-full.txt", "does not start with llms.txt")

  const version = /^- Version of the command line: (\S+)/m.exec(llms.body)?.[1]
  const home = await get("/en", "text/html")
  expect(Boolean(version) && home.body.includes(`"softwareVersion":"${version}"`), "/en", `does not name version ${version} in its JSON-LD`)

  const root = await get("/")
  expect(root.status === 307 && root.link === linkOf(root.location), "/", `answered ${root.status} with the Link header "${root.link}"`)
  const missing = await get("/en/no-such-page", "text/markdown")
  expect(missing.status === 404 && missing.link === "", "/en/no-such-page", `answered ${missing.status} with the Link header "${missing.link}"`)
  return { pages, faults }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const site = process.argv[2]
  if (!site) {
    console.error("usage: node tools/check-agents.mjs <site>")
    process.exit(2)
  }
  checkAgents(site.replace(/\/$/, "")).then(
    ({ pages, faults }) => {
      for (const fault of faults) console.error(fault)
      if (faults.length) process.exit(1)
      console.log(`${pages.length} pages answer an agent as the standard asks`)
    },
    (error) => {
      console.error(error.message)
      process.exit(1)
    },
  )
}
