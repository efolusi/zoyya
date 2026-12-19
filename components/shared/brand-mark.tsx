/**
 * The zoyya mark: a rounded square, a program, with a Z cut out of it. The diagonal of the Z is
 * broken by a narrow gap, a gate: one connection, stopped until someone decides. One colour,
 * 64 x 64, drawn in the family of the other product marks of efolusi/efolusi
 * (public/<product>.svg). The same path is in app/icon.svg and in the social card
 * (lib/landing/og-card.tsx); test/brand-mark.test.ts keeps the three equal.
 *
 * The mark has no file in efolusi/efolusi yet. Until it is added there (public/zoyya.svg), this is
 * the only copy of it.
 *
 * Inked in var(--logo-mark), which follows the theme (app/globals.css). The size is the svg's own
 * width and height: a style attribute would be refused by the Content-Security-Policy.
 * Decorative: the wordmark text next to it carries the name, so it is aria-hidden.
 */
export const MARK_VIEWBOX = "0 0 64 64"
export const MARK_PATH =
  "M19 6H45A13 13 0 0 1 58 19V45A13 13 0 0 1 45 58H19A13 13 0 0 1 6 45V19A13 13 0 0 1 19 6ZM17 17H47V23.5L35.81 33.31L31.2 28.06L36.4 23.5H17ZM32.8 35.94L27.6 40.5H47V47H17V40.5L28.19 30.69Z"

export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <span aria-hidden="true" className="kl-mark">
      <svg viewBox={MARK_VIEWBOX} width={size} height={size} fill="currentColor" focusable="false">
        <path d={MARK_PATH} fillRule="evenodd" clipRule="evenodd" />
      </svg>
    </span>
  )
}
