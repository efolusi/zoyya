/**
 * The zoyya mark: a rounded square, a program, with a Z cut out of it. The diagonal of the Z is
 * broken by a narrow gap, a gate: one connection, stopped until someone decides.
 *
 * The files are the ones of efolusi/efolusi (brand/logos/zoyya-light.svg and zoyya-dark.svg), copied
 * byte for byte into public/brand/: olive #545A2A on a light page, #C3C88A on a dark one. Both are in
 * the page and the theme shows one (app/globals.css), so the right one is there before any script runs.
 * test/brand-mark.test.ts keeps the files equal to the path below, which the social card draws
 * (lib/site/og-card.tsx).
 *
 * The size is the img's own width and height: a style attribute would be refused by the
 * Content-Security-Policy. Decorative: the wordmark text next to it carries the name, so the alt is empty.
 */
export const MARK_VIEWBOX = "0 0 64 64"
export const MARK_PATH =
  "M19 6H45C52.18 6 58 11.82 58 19V45C58 52.18 52.18 58 45 58H19C11.82 58 6 52.18 6 45V19C6 11.82 11.82 6 19 6ZM17 17H47V23.5L35.81 33.31L31.2 28.06L36.4 23.5H17ZM32.8 35.94L27.6 40.5H47V47H17V40.5L28.19 30.69Z"
/** The two colours of the mark, light and dark (brand/logos/forms.json of efolusi/efolusi). */
export const MARK_COLOURS = { light: "#545A2A", dark: "#C3C88A" } as const
/** Where the two files are served. */
export const MARK_FILES = { light: "/brand/zoyya-light.svg", dark: "/brand/zoyya-dark.svg" } as const

export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <span aria-hidden="true" className="kl-mark">
      {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG served as is: nothing to optimise */}
      <img className="kl-mark-light" src={MARK_FILES.light} alt="" width={size} height={size} />
      {/* eslint-disable-next-line @next/next/no-img-element -- a small SVG served as is: nothing to optimise */}
      <img className="kl-mark-dark" src={MARK_FILES.dark} alt="" width={size} height={size} />
    </span>
  )
}
