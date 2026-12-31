import { agentResponse, markdownPath } from "@efolusi/meridian/agent"

/** Reads one of the static assets of the Worker, where the Markdown copies are (tools/markdown.mjs writes them in the build). */
type ReadAsset = (request: Request) => Promise<Response>

/** An address that can be a page: /en, /id and what is below them, without a file extension. */
const PAGE = /^\/(?:en|id)(?:\/[^.]*)?$/

/**
 * What an AI agent gets from a page, by the standard of every Efolusi site (Meridian's @efolusi/meridian/agent):
 *
 * - `Accept: text/markdown` ranked above HTML answers the Markdown copy of the page, the file that also answers
 *   at the page's address with .md (/en/pricing.md);
 * - the HTML page carries a Link header to /llms.txt and to its Markdown copy;
 * - both say `Vary: Accept`, so a cache keeps them apart.
 *
 * An address with no copy (a 404, a redirect) answers as it would without this, with no Link header: there is no
 * copy to name. Files, other methods and /healthz pass untouched.
 */
export async function answerForAgents(request: Request, readAsset: ReadAsset, page: () => Promise<Response>): Promise<Response> {
  const url = new URL(request.url)
  if ((request.method !== "GET" && request.method !== "HEAD") || !PAGE.test(url.pathname)) return page()
  const answer = await agentResponse(request, {
    html: page,
    markdown: () => readAsset(new Request(new URL(markdownPath(url.pathname), url), { method: request.method })),
  })
  if (answer.status !== 200) answer.headers.delete("link")
  return answer
}
