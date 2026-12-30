import { chooseLanguage, guessRedirectHeaders, languageCookie } from "@efolusi/meridian/lang"
import type { Lang } from "./site/i18n"

/**
 * The language rule of every Efolusi site (Meridian's @efolusi/meridian/lang), on this site's addresses:
 * English at the root, Indonesian under /id.
 *
 * - `/` picks the language: the stored choice (cookie `lang`), then the browser's Accept-Language, then the
 *   country, then English. Indonesian is a 307 to /id with `Cache-Control: private, no-store`; English is the
 *   page itself.
 * - `/en` and `/en/<page>` are a 308 to `/` and `/<page>` that also stores lang=en: the language switch to
 *   English goes there, so a reader who chose Indonesian can switch back.
 * - Reading a page stores its language when the cookie says another one, on a response kept out of shared
 *   caches. An English page read with no cookie stores nothing: English is what the reader gets anyway.
 */

/** A redirect to answer instead of the page, or null to let the page answer. */
export function languageRedirect(request: Request): Response | null {
  const url = new URL(request.url)
  const path = url.pathname
  if (path === "/en" || path.startsWith("/en/")) {
    // One leading slash only, so the Location always stays on this site.
    const rest = `/${path.slice(3).replace(/^[/\\]+/, "")}`
    return new Response(null, {
      status: 308,
      headers: { Location: `${rest}${url.search}`, "Set-Cookie": languageCookie("en"), "Cache-Control": "private, no-store" },
    })
  }
  if (path === "/" && chooseLanguage(request).lang === "id") {
    return new Response(null, { status: 307, headers: { Location: `/id${url.search}`, ...guessRedirectHeaders() } })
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
 * longer the same answer for everyone. The root, which the guess decides, varies by cookie and browser
 * language either way.
 */
export function withLanguage(request: Request, response: Response): Response {
  if (response.status !== 200 || !(response.headers.get("content-type") ?? "").startsWith("text/html")) return response
  const path = new URL(request.url).pathname
  const lang = langOfPath(path)
  const stored = storedLang(request)
  const store = stored !== lang && !(stored === "" && lang === "en")
  if (!store && path !== "/") return response
  const headers = new Headers(response.headers)
  if (path === "/") headers.set("Vary", "Cookie, Accept-Language")
  if (store) {
    headers.append("Set-Cookie", languageCookie(lang))
    headers.set("Cache-Control", "private, no-store")
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}
