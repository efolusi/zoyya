/**
 * The zoyya mark: a rounded square with a Z cut out of it, drawn as a bus of three traces that fans
 * out to ring pads at both ends.
 *
 * The files are the ones of efolusi/efolusi (brand/logos/zoyya-light.svg and zoyya-dark.svg), copied
 * byte for byte into public/brand/: olive #3C4110 on a light page, #C3C88A on a dark one. Both are in
 * the page and the theme shows one (app/globals.css), so the right one is there before any script runs.
 * test/brand-mark.test.ts keeps the files equal to the path below, which the social card draws
 * (lib/site/og-card.tsx).
 *
 * The size is the img's own width and height: a style attribute would be refused by the
 * Content-Security-Policy. Decorative: the wordmark text next to it carries the name, so the alt is empty.
 */
export const MARK_VIEWBOX = "0 0 64 64"
export const MARK_PATH =
  "M19 6H45A13 13 0 0 1 58 19V45A13 13 0 0 1 45 58H19A13 13 0 0 1 6 45V19A13 13 0 0 1 19 6ZM17.74 14.443L17.621 14.443A2.261 2.261 0 0 1 19.22 15.105L20.087 15.973L32.537 15.973A9.377 9.377 0 0 1 39.168 31.98L33.229 37.919L43.913 37.919L44.78 37.052A2.261 2.261 0 0 1 46.379 36.389L46.26 36.389A2.394 2.394 0 1 1 46.26 38.916L46.489 38.916L45.622 39.784A2.261 2.261 0 0 1 44.023 40.446L31.463 40.446A1.796 1.796 0 0 1 30.193 37.381L37.381 30.193A6.85 6.85 0 0 0 32.537 18.5L19.977 18.5A2.261 2.261 0 0 1 18.378 17.838L17.511 16.97L17.74 16.97A2.394 2.394 0 1 1 17.74 14.443ZM14.742 15.707a0.964 0.964 0 1 0 1.929 0a0.964 0.964 0 1 0 -1.929 0ZM47.329 37.653a0.964 0.964 0 1 0 1.929 0a0.964 0.964 0 1 0 -1.929 0ZM17.74 19.763L32.537 19.763A5.586 5.586 0 0 1 36.487 29.3L29.3 36.487A3.059 3.059 0 0 0 31.463 41.71L46.26 41.71A2.394 2.394 0 1 1 46.26 44.237L31.463 44.237A5.586 5.586 0 0 1 27.513 34.7L34.7 27.513A3.059 3.059 0 0 0 32.537 22.29L17.74 22.29A2.394 2.394 0 1 1 17.74 19.763ZM14.742 21.027a0.964 0.964 0 1 0 1.929 0a0.964 0.964 0 1 0 -1.929 0ZM47.329 42.973a0.964 0.964 0 1 0 1.929 0a0.964 0.964 0 1 0 -1.929 0ZM17.74 25.084L17.511 25.084L18.378 24.216A2.261 2.261 0 0 1 19.977 23.554L32.537 23.554A1.796 1.796 0 0 1 33.807 26.619L26.619 33.807A6.85 6.85 0 0 0 31.463 45.5L44.023 45.5A2.261 2.261 0 0 1 45.622 46.162L46.489 47.03L46.26 47.03A2.394 2.394 0 1 1 46.26 49.557L46.379 49.557A2.261 2.261 0 0 1 44.78 48.895L43.913 48.027L31.463 48.027A9.377 9.377 0 0 1 24.832 32.02L30.771 26.081L20.087 26.081L19.22 26.948A2.261 2.261 0 0 1 17.621 27.611L17.74 27.611A2.394 2.394 0 1 1 17.74 25.084ZM14.742 26.347a0.964 0.964 0 1 0 1.929 0a0.964 0.964 0 1 0 -1.929 0ZM47.329 48.293a0.964 0.964 0 1 0 1.929 0a0.964 0.964 0 1 0 -1.929 0Z"
/** The two colours of the mark, light and dark (brand/logos/forms.json of efolusi/efolusi). */
export const MARK_COLOURS = { light: "#3C4110", dark: "#C3C88A" } as const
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
