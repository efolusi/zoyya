import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { answerForAgents } from "../lib/agent-answer"
import { languageRedirect } from "../lib/lang-route"

// What the Worker answers an AI agent: the Markdown copy of a page to `Accept: text/markdown`, and a Link header on
// the HTML page. CI asks the same of the built Worker (tools/check-agents.mjs).
const MARKDOWN = '---\ntitle: "Pricing"\n---\n\n# Pricing\n'
const LINK = '</llms.txt>; rel="describedby"; type="text/plain", </en/pricing.md>; rel="alternate"; type="text/markdown"'

const ask = async (path: string, init: RequestInit = {}, page: () => Response = () => html(200)) => {
  const files: string[] = []
  const readAsset = async (request: Request) => {
    const { pathname } = new URL(request.url)
    files.push(`${request.method} ${pathname}`)
    return pathname === "/en/pricing.md" ? new Response(MARKDOWN, { headers: { "content-type": "text/markdown" } }) : new Response("none", { status: 404 })
  }
  const response = await answerForAgents(new Request(`https://zoyya.efolusi.com${path}`, init), readAsset, async () => page())
  return { files, response }
}
const html = (status: number, headers: Record<string, string> = {}) =>
  new Response("<html></html>", { status, headers: { "content-type": "text/html; charset=utf-8", ...headers } })
const agent = { headers: { accept: "text/markdown" } }

describe("a page asked for by an AI agent", () => {
  it("answers its Markdown copy, apart from the HTML in a cache", async () => {
    const { files, response } = await ask("/en/pricing", agent)
    expect(files).toEqual(["GET /en/pricing.md"])
    expect(response.status).toBe(200)
    expect(response.headers.get("content-type")).toBe("text/markdown; charset=utf-8")
    expect(response.headers.get("vary")).toBe("Accept")
    expect(await response.text()).toBe(MARKDOWN)
  })

  it("answers HTML to a browser, with the Link header to llms.txt and the copy, and keeps the other Vary values", async () => {
    const { files, response } = await ask("/en/pricing", { headers: { accept: "text/html,application/xhtml+xml,*/*;q=0.8" } }, () => html(200, { vary: "rsc" }))
    expect(files).toEqual([])
    expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8")
    expect(response.headers.get("vary")).toBe("rsc, Accept")
    expect(response.headers.get("link")).toBe(LINK)
  })

  it("answers as before where there is no copy: a 404 and a redirect, with no Link header", async () => {
    const missing = await ask("/en/nope", agent, () => html(404))
    expect(missing.response.status).toBe(404)
    expect(missing.response.headers.get("link")).toBeNull()
    const moved = await ask("/en/", agent, () => html(308, { location: "/en" }))
    expect(moved.response.status).toBe(308)
    expect(moved.response.headers.get("location")).toBe("/en")
    expect(moved.response.headers.get("link")).toBeNull()
  })

  it("touches no file, no other method and no address outside the two languages", async () => {
    for (const [path, init] of [
      ["/healthz", agent],
      ["/llms.txt", agent],
      ["/english", agent],
      ["/en/opengraph.png", agent],
      ["/en/pricing", { ...agent, method: "POST" }],
    ] as [string, RequestInit][]) {
      const answer = html(200)
      const { files, response } = await ask(path, init, () => answer)
      expect(response, path).toBe(answer)
      expect(files, path).toEqual([])
    }
  })

  it("names llms.txt and the Markdown home from the picker at the root too", () => {
    const response = languageRedirect(new Request("https://zoyya.efolusi.com/", { headers: { "accept-language": "id" } }))
    expect(response?.headers.get("link")).toBe('</llms.txt>; rel="describedby"; type="text/plain", </id.md>; rel="alternate"; type="text/markdown"')
  })
})

describe("the Worker", () => {
  it("puts the answer for agents around every page", () => {
    expect(readFileSync("worker.ts", "utf8")).toContain("return answerForAgents(request, (file) => env.ASSETS.fetch(file), async () => {")
  })

  it("has the Markdown copies made between the page build and the copy of public/ into its assets", () => {
    expect(readFileSync("open-next.config.ts", "utf8")).toContain("buildCommand: 'pnpm run build && node tools/markdown.mjs'")
    for (const path of ["/public/en.md", "/public/en/", "/public/id.md", "/public/id/"]) expect(readFileSync(".gitignore", "utf8").split("\n")).toContain(path)
  })

  it("declares exactly the bindings of wrangler.jsonc", () => {
    // The type is written by hand: a binding added to one and not the other fails here.
    const config = JSON.parse(readFileSync("wrangler.jsonc", "utf8").replace(/^\s*\/\/.*$/gm, "")) as Record<string, unknown>
    const OTHER = ["$schema", "name", "main", "compatibility_date", "compatibility_flags", "observability", "routes", "workers_dev", "preview_urls"]
    expect(Object.keys(config).filter((key) => !OTHER.includes(key))).toEqual(["assets"])
    const env = /^type Env = \{ (\w+): [^\n]*\}$/m.exec(readFileSync("worker.ts", "utf8"))?.[1]
    expect(env).toBe((config.assets as { binding: string }).binding)
  })
})
