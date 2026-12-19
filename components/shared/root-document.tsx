import type { ReactNode } from "react"
import "@/app/globals.css"
import { AppProviders } from "@/components/shared/app-providers"
import { SkipLink } from "@/components/shared/skip-link"
import { COPY, type Lang } from "@/lib/landing/copy"
import { THEME_SCRIPT } from "@/lib/theme"

// Fonts (Figtree body / Bricolage display / JetBrains mono) ship as @font-face
// and CSS tokens from @efolusi/meridian, imported via globals.css. No next/font.

/**
 * The <html> of every page. A root layout is a file, not a request: app/(en) and
 * app/(id) each pass their own language, so the language is part of the
 * prerendered page and nothing has to look at the request to write it.
 */
export function RootDocument({ lang, children }: { lang: Lang; children: ReactNode }) {
  return (
    <html lang={lang} suppressHydrationWarning>
      <body suppressHydrationWarning>
        {/* First in <body>, so it runs before anything is painted. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <SkipLink>{COPY[lang].header.skipLabel}</SkipLink>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  )
}
