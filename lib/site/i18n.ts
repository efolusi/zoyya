/**
 * The two languages of the site and the six pages each one has. English lives at the root, Indonesian
 * under /id, with the same page names (/pricing and /id/pricing), so the switch between them only adds
 * or drops the /id in front.
 */

export type Lang = "en" | "id"

export const LANGS: readonly Lang[] = ["en", "id"]

export type Page = "home" | "pricing" | "compare" | "security" | "docs" | "download"

export const PAGES: readonly Page[] = ["home", "pricing", "compare", "security", "docs", "download"]

const SLUG: Record<Page, string> = {
  home: "",
  pricing: "pricing",
  compare: "compare",
  security: "security",
  docs: "docs",
  download: "download",
}

/** The path of a page in a language: `/`, `/pricing`, `/id`, `/id/pricing`. A hash is kept as given. */
export function pathOf(lang: Lang, page: Page, hash = ""): string {
  const slug = SLUG[page]
  const base = lang === "en" ? `/${slug}` : slug ? `/id/${slug}` : "/id"
  return `${base}${hash ? `#${hash}` : ""}`
}

/**
 * Where the language switch leads: the same page in the other language. A switch to English goes through
 * /en/<page>, whose 308 to /<page> also stores lang=en (lib/lang-route.ts); a plain link to /<page> would send
 * a reader who chose Indonesian back to /id from the home page.
 */
export function switchPath(to: Lang, path: string): string {
  return to === "en" ? `/en${path === "/" ? "" : path}` : path
}

/** The other language, for the switch in the header and the footer. */
export function otherLang(lang: Lang): Lang {
  return lang === "en" ? "id" : "en"
}
