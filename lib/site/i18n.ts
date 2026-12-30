/**
 * The two languages of the site and the six pages each one has. Each page has one fixed address per
 * language, English under /en and Indonesian under /id, with the same page names (/en/pricing and
 * /id/pricing), so the switch between them only swaps the prefix. The root `/` is not a page: it only picks
 * a language (lib/lang-route.ts).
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

/** The path of a page in a language: `/en`, `/en/pricing`, `/id`, `/id/pricing`. A hash is kept as given. */
export function pathOf(lang: Lang, page: Page, hash = ""): string {
  const slug = SLUG[page]
  return `/${lang}${slug ? `/${slug}` : ""}${hash ? `#${hash}` : ""}`
}

/** The slugs of the pages, for the 308 from the old English addresses without /en (lib/lang-route.ts). */
export const SLUGS: readonly string[] = PAGES.map((page) => SLUG[page]).filter(Boolean)

/** The other language, for the switch in the header and the footer. */
export function otherLang(lang: Lang): Lang {
  return lang === "en" ? "id" : "en"
}
