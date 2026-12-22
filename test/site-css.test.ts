import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

// Rules of the stylesheets that pin what the walk of 2026-12-22 found. Each was a fault in a real browser first.
const css = readFileSync("components/site/site.css", "utf8")
// Comments may name what a sheet leaves out; only the rules are read.
const globals = readFileSync("app/globals.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "")

/** The body of the first rule whose selector is exactly `selector`, inside an optional media query. */
function rule(selector: string, media?: string): string {
  const source = media ? (css.split(`@media ${media} {`)[1] ?? "") : css
  const at = source.indexOf(`${selector} {`)
  return at === -1 ? "" : source.slice(at, source.indexOf("}", at))
}

describe("the site's stylesheets", () => {
  it("load Meridian's tokens and element defaults, not the 320 KB of every component", () => {
    // components.css also removes the outline of parts the site never shows (dialog, input group), which the
    // taste checker reads as a page that hides focus.
    expect(globals).not.toMatch(/@import "@efolusi\/meridian\/styles\.css"|components\.css/)
    for (const file of ["layers", "fonts", "colors", "typography", "spacing", "effects", "base"]) {
      expect(globals).toContain(`@import "@efolusi/meridian/tokens/${file}.css";`)
    }
  })

  it("hide the skip link until it has the focus, and ring it as every control is ringed", () => {
    expect(rule(".skip-link.ef-skip")).toContain("clip-path: inset(50%)")
    expect(rule(".skip-link.ef-skip:focus")).toContain("clip-path: none")
    expect(rule(".skip-link.ef-skip:focus-visible")).toContain("outline: 2px solid var(--text-primary)")
  })

  it("scroll without smoothing, as the approved design does, so a Tab lands on a control already in view", () => {
    expect(globals + css).not.toMatch(/scroll-behavior:\s*smooth/)
  })

  it("ring the comparison table, which takes the focus so a keyboard can scroll it", () => {
    expect(rule(".table-scroll:focus-visible")).toContain("outline: 2px solid var(--text-primary)")
  })

  it("move the header links and buttons into the menu below 1000 px, where the Indonesian words do not fit", () => {
    expect(rule(".nav-links,\n  .head-actions .hide-s", "(max-width: 999px)")).toContain("display: none")
    expect(rule(".menu-btn", "(max-width: 999px)")).toContain("display: flex")
    expect(rule(".mnav", "(min-width: 1000px)")).toContain("display: none")
  })

  it("let a code bar with a badge wrap on a phone, so the file name is not covered", () => {
    expect(rule(".win .bar.bar--badge", "(max-width: 760px)")).toContain("flex-wrap: wrap")
    expect(readFileSync("components/site/parts.tsx", "utf8")).toContain('className={badge ? "bar bar--badge" : "bar"}')
  })

  it("answer the pointer on the pause control, as on the other icon controls", () => {
    // The walk's hover stills showed a Pause motion button that did not change under the pointer.
    expect(css).toMatch(/\.icon-btn:hover,\s*\.menu-btn:hover,\s*\.pause:hover \{\s*border-color: var\(--text-muted\);/)
  })

  it("keep each pause control inside its picture", () => {
    expect(rule(".pic > .pause")).toMatch(/right: 32px;\s*bottom: 32px;/)
  })
})
