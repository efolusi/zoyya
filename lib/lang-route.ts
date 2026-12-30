import { chooseLanguage, guessRedirectHeaders } from "@efolusi/meridian/lang"
import { SLUGS } from "./site/i18n"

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
 * - The choice is kept on the reader's side: a page's own script writes the cookie `lang` when it loads
 *   (components/shared/remember-language.tsx). No page answer carries Set-Cookie, so a page stays one answer
 *   for everyone and a cache may keep it. Only the picker reads the cookie.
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
