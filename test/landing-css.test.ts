import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

// The unit suite has no browser, so it cannot measure a button or a line. The fit was measured in
// headless Chromium at 320, 360, 390 and 1280 px in both languages (see the review text of the
// change); these tests pin the rules that make it fit, so none is dropped by accident.
const css = readFileSync("components/features/landing/landing.css", "utf8")
const globals = readFileSync("app/globals.css", "utf8")

/** The text between the braces of `@media (max-width: <px>px) { ... }`. */
function mediaBlock(source: string, query: string): string {
  const start = source.indexOf(`@media ${query} {`)
  expect(start, `no @media ${query} block`).toBeGreaterThanOrEqual(0)
  let depth = 0
  for (let i = source.indexOf("{", start); i < source.length; i++) {
    if (source[i] === "{") depth++
    if (source[i] === "}" && --depth === 0) return source.slice(source.indexOf("{", start) + 1, i)
  }
  throw new Error("unbalanced braces")
}

/** The declarations of the first rule whose selector is exactly `selector` in a text. */
function rule(source: string, selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  return new RegExp(`(?:^|\\n)\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(source)?.[1] ?? ""
}

describe("the call-to-action buttons on a phone", () => {
  const phone = mediaBlock(css, "(max-width: 640px)")
  const buttons = rule(phone, ".kl-hero__ctas .kl-btn")

  it("wrap their label instead of running past the column", () => {
    // `.kl` clips overflow, so a nowrap label wider than the column loses the arrow circle.
    expect(buttons).toMatch(/white-space:\s*normal/)
  })

  it("grow with the label and keep 52 px as the least", () => {
    expect(buttons).toMatch(/height:\s*auto/)
    expect(buttons).toMatch(/min-height:\s*52px/)
  })

  it("stack in one column", () => {
    expect(rule(phone, ".kl-hero__ctas")).toMatch(/flex-direction:\s*column/)
  })
})

describe("the ledger of what exists and what does not", () => {
  // The identity of the page: a solid rule for what exists, a dashed one for what is only planned. Said in
  // text too (the two column titles), so it never depends on the line style alone.
  it("draws what exists with a solid rule and what is not built with a dashed one", () => {
    expect(rule(css, ".kl-ledger__col--exists")).toMatch(/border-top:\s*2px solid/)
    expect(rule(css, ".kl-ledger__col--missing")).toMatch(/border-top:\s*2px dashed/)
    expect(rule(css, ".kl-ledger__col--missing dl > div")).toMatch(/dashed/)
  })

  it("marks each item with a solid square or a dashed one, which no text selection or screen reader sees", () => {
    expect(rule(css, ".kl-ledger dt::before")).toMatch(/content:\s*""/)
    expect(rule(css, ".kl-ledger__col--missing dt::before")).toMatch(/border:[^;]*dashed/)
  })

  it("draws the planned lines of the plan dashed too, so a plan never looks like a feature", () => {
    expect(rule(css, ".kl-plan__rows")).toMatch(/dashed/)
    expect(rule(css, ".kl-plan__row")).toMatch(/dashed/)
  })

  it("puts the first limit across the width, above the three others", () => {
    expect(rule(css, ".kl-limits > div:first-child")).toMatch(/grid-column:\s*1 \/ -1/)
  })
})

describe("the terminal session", () => {
  it("is a terminal in both themes, on the brand surface, with the key line set apart by weight", () => {
    const session = rule(css, ".kl-code--session")
    expect(session).toMatch(/background:\s*var\(--surface-brand\)/)
    expect(session).toMatch(/color:\s*var\(--brand-50\)/)
    expect(rule(css, ".kl-out--key")).toMatch(/font-weight:\s*700/)
  })

  it("keeps the accent of the headline together on one line", () => {
    expect(rule(css, ".kl-hero h1 .kl-italic")).toMatch(/white-space:\s*nowrap/)
  })
})

describe("the command lines", () => {
  it("break only at spaces: a word never breaks, and the box wraps by space or scrolls", () => {
    expect(rule(css, ".kl-word")).toMatch(/white-space:\s*nowrap/)
    const code = rule(css, ".kl-code")
    expect(code).toMatch(/white-space:\s*pre-wrap/)
    expect(code).toMatch(/overflow-wrap:\s*normal/)
    expect(code).toMatch(/overflow-x:\s*auto/)
    expect(code).not.toMatch(/break-all|break-word|anywhere/)
  })

  it("hang a wrapped line under the command, not under the $ prompt", () => {
    const line = rule(css, ".kl-line")
    expect(line).toMatch(/padding-left:\s*2ch/)
    expect(line).toMatch(/text-indent:\s*-2ch/)
  })

  it("leave the prompt out of a selection", () => {
    expect(rule(css, ".kl-prompt")).toMatch(/user-select:\s*none/)
  })

  it("show a focus ring on a code box that scrolls, since it can be focused", () => {
    expect(css).toMatch(/\.kl :where\(a, button, summary, \[tabindex="0"\]\):focus-visible\s*\{[^}]*box-shadow:[^}]*focus-ring-color/)
  })
})

describe("the header on a phone", () => {
  const tablet = mediaBlock(css, "(max-width: 900px)")

  it("keeps the section links on screen instead of hiding them", () => {
    expect(rule(tablet, ".kl-nav")).not.toMatch(/display:\s*none/)
    expect(rule(tablet, ".kl-nav")).toMatch(/flex-wrap:\s*wrap/)
    expect(rule(tablet, ".kl-nav a")).toMatch(/height:\s*44px/)
  })

  it("stops being sticky, so two rows of header do not hold a quarter of the screen", () => {
    expect(rule(tablet, ".kl-header")).toMatch(/position:\s*static/)
    expect(rule(css, ".kl-header")).toMatch(/position:\s*sticky/)
  })

  it("leaves a section clear of the sticky header when a link jumps to it", () => {
    expect(rule(css, ".kl-sec")).toMatch(/scroll-margin-top:\s*var\(--kl-nav-h\)/)
  })
})

describe("focus, motion and the skip link", () => {
  it("never removes the outline without a replacement ring", () => {
    for (const source of [css, globals]) {
      for (const m of source.matchAll(/([^{}]*)\{([^}]*outline:\s*none[^}]*)\}/g)) {
        // <main> takes focus only from the skip link (tabindex -1) and is not a stop of the Tab key, so it
        // shows no ring, as in every page of the family. Every other rule that drops the outline names its ring.
        if (m[1].trim() === ".kl-main") continue
        expect(m[2], m[1].trim()).toMatch(/box-shadow:[^;]*focus-ring-color/)
      }
    }
  })

  it("keeps smooth scrolling for people who have not asked for less motion only", () => {
    expect(globals).toMatch(/@media \(prefers-reduced-motion: no-preference\)\s*\{\s*html\s*\{\s*scroll-behavior:\s*smooth/)
    expect(globals.replace(/@media \(prefers-reduced-motion: no-preference\)[\s\S]*?\n\}\n/, "")).not.toContain("scroll-behavior")
  })

  it("has no motion that loops, and stops the transitions when asked to", () => {
    expect(css).not.toMatch(/animation|@keyframes/)
    expect(mediaBlock(css, "(prefers-reduced-motion: reduce)")).toMatch(/transition:\s*none/)
  })

  it("clips the skip link until it has focus, and then shows it", () => {
    expect(rule(globals, ".kl-skip")).toMatch(/clip:\s*rect\(0 0 0 0\)/)
    expect(rule(globals, ".kl-skip:focus")).toMatch(/position:\s*fixed/)
    expect(rule(globals, ".kl-skip:focus")).toMatch(/min-height:\s*44px/)
  })

  it("flips the ink of the mark with the theme", () => {
    expect(rule(globals, ":root")).toContain("--logo-mark: var(--brand-800)")
    expect(rule(globals, '[data-theme="dark"]')).toContain("--logo-mark: var(--brand-300)")
  })
})
