import { SkipLink } from "@efolusi/meridian"
import type { ReactNode } from "react"
import "@/app/globals.css"
import { AppProviders } from "@/components/shared/app-providers"
import { COPY, type Lang } from "@/lib/landing/copy"
import { THEME_SCRIPT } from "@/lib/theme"

// Fonts (Figtree body / Bricolage display / JetBrains mono) ship as @font-face
// and CSS tokens from @efolusi/meridian, imported via globals.css. No next/font.

/**
 * The <html> of every page. A root layout is a file, not a request: app/(en) and
 * app/(id) each pass their own language, so the language is part of the
 * prerendered page and nothing has to look at the request to write it.
 *
 * `data-page-transition="off"`: Meridian's stylesheet cross-fades every page change in one
 * origin; this site changes page without it. `data-shape="pill"`: Meridian's pressable parts
 * take full pill corners, as the site's own controls do.
 *
 * The skip link is Meridian's: the first stop of the Tab key, it moves focus to
 * `<main id="main">` on every page.
 */
export function RootDocument({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <html lang={lang} data-page-transition="off" data-shape="pill" suppressHydrationWarning>
      <body suppressHydrationWarning>
        {/* First in <body>, so it runs before anything is painted. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <SkipLink>{COPY[lang].header.skipLabel}</SkipLink>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  )
}
