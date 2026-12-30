import type { Lang } from "../site/i18n"

/**
 * Title of a 404, in each language: the English one for app/global-not-found.tsx, and one for the 404 of each
 * language (app/(en)/en/missing/page.tsx, app/(id)/id/missing/page.tsx). Used as an absolute title so it reads
 * "Page not found · Zoyya" instead of going through the layouts' "%s | Zoyya" template.
 */
export const NOT_FOUND_TITLE: Record<Lang, string> = {
  en: "Page not found · Zoyya",
  id: "Halaman tidak ditemukan · Zoyya",
}
