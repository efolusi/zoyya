import { linkHeader } from "@efolusi/meridian/agent"
import { chooseLanguage, guessRedirectHeaders } from "@efolusi/meridian/lang"
import { SLUGS } from "./site/i18n"

/**
 * The language rule of every Efolusi site (Meridian's @efolusi/meridian/lang), on this site's fixed addresses:
 * English under /en, Indonesian under /id.
 *
 * - `/` is not a page, only the picker: a 307 to /en or /id by the stored choice (cookie `lang`), then the
 *   browser's Accept-Language, then the country, then English, with `Cache-Control: private, no-store`.
 *   Its Link header names /llms.txt and the Markdown copy of the page it leads to, for an agent that asks the root.
 * - `/en/*` and `/id/*` are the pages. They never redirect by visitor.
 * - The English addresses from before /en (/pricing, /docs/<page> and the other page names) are a permanent
 *   308 to the same page under /en, because links from outside point there. Only those page names move, so
 *   every Location starts with /en/ and stays on this site.
 * - The choice is kept on the reader's side: a page's own script writes the cookie `lang` when it loads
 *   (components/shared/remember-language.tsx). No page answer carries Set-Cookie, so a page stays one answer
 *   for everyone and a cache may keep it. Only the picker reads the cookie.
 */

/** A redirect to answer instead of the page, or null to let the page answer. */
export function languageRedirect(request: Request): Response | null {
  const url = new URL(request.url)
  const path = url.pathname
  if (path === "/") {
    const home = `/${chooseLanguage(request).lang}`
    return new Response(null, { status: 307, headers: { Location: `${home}${url.search}`, Link: linkHeader(home), ...guessRedirectHeaders() } })
  }
  const first = path.split("/")[1]
  if (SLUGS.includes(first)) {
    return new Response(null, { status: 308, headers: { Location: `/en${path}${url.search}` } })
  }
  return null
}

/** The address of the not-found page in the language of a path under /en or /id, or null for any other path. */
export function missingPath(path: string): string | null {
  const lang = /^\/(en|id)(?:\/|$)/.exec(path)?.[1]
  return lang ? `/${lang}/missing` : null
}

/**
 * A 404 under /en or /id, in the language of its path. Next has one 404 for a path no route matches
 * (app/global-not-found.tsx, in both languages, English first, as it cannot know the path); a path under a language
 * gets that language's own, prerendered as an ordinary page at /en/missing and /id/missing
 * (app/(en)/en/missing/page.tsx, app/(id)/id/missing/page.tsx), answered with status 404. Next records a 404 in
 * the build only for its own /_not-found, so the two pages leave the build as a 200: the Worker gives them, and
 * every path under their language that is not a page, their 404 here. Only a page is swapped or marked: the
 * payload a link prefetches (text/x-component), any other method and any other answer pass as they are.
 * `fetchPage` asks the site itself.
 */
export async function notFoundInLanguage(request: Request, response: Response, fetchPage: (request: Request) => Promise<Response>): Promise<Response> {
  if (request.method !== "GET" && request.method !== "HEAD") return response
  if (!(response.headers.get("content-type") ?? "").startsWith("text/html")) return response
  const url = new URL(request.url)
  const missing = missingPath(url.pathname)
  if (!missing) return response
  if (url.pathname === missing) {
    return response.status === 404 ? response : new Response(response.body, { status: 404, statusText: "Not Found", headers: response.headers })
  }
  if (response.status !== 404) return response
  const page = await fetchPage(new Request(new URL(missing, url), { method: request.method, headers: request.headers }))
  if (!(page.headers.get("content-type") ?? "").startsWith("text/html")) {
    await page.body?.cancel()
    return response
  }
  await response.body?.cancel()
  return new Response(page.body, { status: 404, statusText: "Not Found", headers: page.headers })
}
