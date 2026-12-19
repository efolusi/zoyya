/**
 * First focusable element on every page: one Tab and Enter moves a keyboard
 * user past the header and navigation into the page content.
 *
 * Same contract as Meridian's SkipLink (added in @efolusi/meridian 1.21.9; this
 * site is locked to 1.21.7). Swap it for the Meridian component once the
 * dependency is bumped.
 *
 * The target is `<main id="main" tabIndex={-1}>` on every surface. Without
 * tabIndex={-1} Safari and Firefox scroll to the landmark but leave focus in the
 * header, so the next Tab walks back into the navigation the user skipped.
 *
 * Clipped, not display:none (see .kl-skip in app/globals.css): a hidden skip
 * link that leaves the focus order is worse than none.
 */
export const MAIN_CONTENT_ID = "main"

export function SkipLink({ children = "Skip to content" }: { children?: React.ReactNode }) {
  return (
    <a href={`#${MAIN_CONTENT_ID}`} className="kl-skip">
      {children}
    </a>
  )
}
