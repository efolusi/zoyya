import { createServer, type Server } from "node:http"
import { type AddressInfo } from "node:net"
import { afterEach, describe, expect, it } from "vitest"
import { robotsTxt } from "../app/robots.txt/route"
import { checkAgents } from "../tools/check-agents.mjs"

// The check CI makes of the built Worker, against a stand-in of one page: right as it is, and with one fault at a time.
type Answer = { status?: number; headers?: Record<string, string>; body?: string }
const text = { "content-type": "text/plain; charset=utf-8" }
const link = (page: string) => `</llms.txt>; rel="describedby"; type="text/plain", <${page}.md>; rel="alternate"; type="text/markdown"`
const markdown: Answer = { headers: { "content-type": "text/markdown; charset=utf-8", vary: "Accept" }, body: '---\ntitle: "Zoyya"\ndescription: "A firewall."\n---\n\n# Zoyya\n' }
const llms = "# Zoyya\n\n> A firewall.\n\n- Version of the command line: 1.2.3 (x)\n\n- [Zoyya](https://zoyya.efolusi.com/en.md): A firewall.\n"
const good: Record<string, Answer> = {
  "/robots.txt": { headers: text, body: robotsTxt() },
  "/sitemap.xml": { headers: { "content-type": "application/xml" }, body: "<urlset><url><loc>https://zoyya.efolusi.com/en</loc></url></urlset>" },
  "/en": { headers: { "content-type": "text/html; charset=utf-8", vary: "rsc, Accept", link: link("/en") }, body: '{"softwareVersion":"1.2.3"}' },
  "/en as Markdown": markdown,
  "/en.md": markdown,
  "/llms.txt": { headers: text, body: llms },
  "/llms-full.txt": { headers: text, body: `${llms}\n## Guide\n` },
  "/": { status: 307, headers: { location: "/en", link: link("/en") } },
}

let server: Server | undefined
afterEach(() => {
  server?.close()
})

async function faultsWith(change: Record<string, Answer> = {}): Promise<string[]> {
  const answers = { ...good, ...change }
  server = createServer((request, response) => {
    const path = request.url ?? "/"
    const answer = (request.headers.accept === "text/markdown" ? answers[`${path} as Markdown`] : undefined) ?? answers[path] ?? { status: 404, headers: { "content-type": "text/html" } }
    response.writeHead(answer.status ?? 200, answer.headers)
    response.end(answer.body)
  })
  await new Promise<void>((resolve) => server!.listen(0, "127.0.0.1", resolve))
  return (await checkAgents(`http://127.0.0.1:${(server!.address() as AddressInfo).port}`)).faults
}

describe("the check of what an agent gets", () => {
  it("finds nothing on a site that answers as the standard asks", async () => {
    expect(await faultsWith()).toEqual([])
  })

  it.each<[string, Record<string, Answer>, RegExp]>([
    ["a robots.txt with one crawler", { "/robots.txt": { headers: text, body: "User-agent: *\nAllow: /\n" } }, /^\/robots\.txt names fewer than 17 crawlers$/],
    ["a page with no Link header", { "/en": { ...good["/en"], headers: { "content-type": "text/html", vary: "Accept" } } }, /^\/en has the Link header ""$/],
    ["a page that a cache would mix up", { "/en": { ...good["/en"], headers: { ...good["/en"].headers, vary: "rsc" } } }, /^\/en does not vary by Accept$/],
    ["HTML to an agent", { "/en as Markdown": good["/en"] }, /^\/en answered an agent 200 text\/html/],
    ["a copy that is not there", { "/en.md": { status: 404 } }, /^\/en\.md answered 404/],
    ["an llms.txt that links the HTML page", { "/llms.txt": { headers: text, body: llms.replace("/en.md", "/en") } }, /^\/llms\.txt does not link the Markdown copy/],
    ["another version in the JSON-LD", { "/en": { ...good["/en"], body: '{"softwareVersion":"1.2.2"}' } }, /^\/en does not name version 1\.2\.3/],
    ["a root with no Link header", { "/": { status: 307, headers: { location: "/en" } } }, /^\/ answered 307 with the Link header ""$/],
  ])("names %s", async (_what, change, fault) => {
    expect((await faultsWith(change)).filter((line) => fault.test(line))).toHaveLength(1)
  })
})
