import type { Page } from "../site/i18n"

/**
 * The date each page's content last changed, YYYY-MM-DD, for the sitemap's lastmod and the docs page's
 * dateModified. next.config.ts reads it from git at build time (lib/seo/lastmod-git.ts) and inlines it as
 * PAGE_LASTMOD, because a Worker has no git to ask. A build without history (a shallow clone) has no
 * true date, so the map is empty and the date is left out: never the build time.
 */
export function pageLastModified(page: Page, raw: string | undefined = process.env.PAGE_LASTMOD): string | undefined {
  if (!raw) return undefined
  try {
    const date = (JSON.parse(raw) as Record<string, unknown>)[page]
    return typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined
  } catch {
    return undefined
  }
}
