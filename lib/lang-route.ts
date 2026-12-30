import { chooseLanguage, guessRedirectHeaders, languageCookie } from "@efolusi/meridian/lang"
import { SLUGS, type Lang } from "./site/i18n"

/**
 * The language rule of every Efolusi site (Meridian's @efolusi/meridian/lang), on this site's fixed addresses:
 * English under /en, Indonesian under /id.
 *
 * - `/` is not a page, only the picker: a 307 to /en or /id by the stored choice (cookie `lang`), then the
 *   browser's Accept-Language, then the country, then English, with `Cache-Control: private, no-store`.
 * - `/en/*` and `/id/*` are the pages. They never redirect by visitor.
 * - The English addresses from before /en (/pricing, /docs/<page> and the other page names) are a permanent
 *   308 to the same page under /en, because links from outside point there. Only those page names move, so
 *   every Location starts with /en/ and stays on this site.
 * - Reading a page stores its language when the cookie says another one, on a response kept out of shared
 *   caches. An English page read with no cookie stores nothing: English is what the picker gives anyway.
 */

/** A redirect to answer instead of the page, or null to let the page answer. */
export function languageRedirect(request: Request): Response | null {
  const url = new URL(request.url)
  const path = url.pathname
  if (path === "/") {
    return new Response(null, { status: 307, headers: { Location: `/${chooseLanguage(request).lang}${url.search}`, ...guessRedirectHeaders() } })
  }
  const first = path.split("/")[1]
  if (SLUGS.includes(first)) {
    return new Response(null, { status: 308, headers: { Location: `/en${path}${url.search}` } })
  }
  return null
}

/** The language of a page address. */
export function langOfPath(path: string): Lang {
  return path === "/id" || path.startsWith("/id/") ? "id" : "en"
}

/** The language cookie a request carries, if it is one of ours. */
function storedLang(request: Request): string {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [name, value] = part.split("=").map((s) => s.trim())
    if (name === "lang") return value ?? ""
  }
  return ""
}

/**
 * A page (HTML) read in a language its cookie does not name gets the cookie, and leaves private: it is no
 * longer the same answer for everyone.
 */
export function withLanguage(request: Request, response: Response): Response {
  if (response.status !== 200 || !(response.headers.get("content-type") ?? "").startsWith("text/html")) return response
  const path = new URL(request.url).pathname
  const lang = langOfPath(path)
  const stored = storedLang(request)
  const store = stored !== lang && !(stored === "" && lang === "en")
  if (!store) return response
  const headers = new Headers(response.headers)
  headers.append("Set-Cookie", languageCookie(lang))
  headers.set("Cache-Control", "private, no-store")
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}
