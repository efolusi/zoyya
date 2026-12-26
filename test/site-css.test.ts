import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

// Rules of the stylesheets that pin what the walk of 2026-12-22 found. Each was a fault in a real browser first.
const css = readFileSync("components/site/site.css", "utf8")
// Comments may name what a sheet leaves out; only the rules are read.
const globals = readFileSync("app/globals.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, "")

/** The bodies of every rule outside a media query whose selector list holds `selector`, joined. */
function rulesFor(selector: string): string {
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "")
  return [...flat.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, sel]) => sel.split(",").map((s) => s.trim()).includes(selector))
    .map(([, , body]) => body)
    .join("\n")
}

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
    expect(globals).toContain(`@import "@efolusi/meridian/base.css";`)
    expect(globals).not.toMatch(/@import "@efolusi\/meridian\/(tokens\/|[a-z]+\/[A-Z])/)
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

  it("move the header links and tools into the menu below 860 px, leaving the logo and the menu button (header standard)", () => {
    expect(rule(".nav-links,\n  .head-actions > .head-tools", "(max-width: 859px)")).toContain("display: none")
    expect(rule(".menu-btn", "(max-width: 859px)")).toContain("display: flex")
    expect(rule(".mnav", "(min-width: 860px)")).toContain("display: none")
  })

  it("let a code bar with a badge wrap on a phone, so the file name is not covered", () => {
    expect(rule(".win .bar.bar--badge", "(max-width: 760px)")).toContain("flex-wrap: wrap")
    expect(readFileSync("components/site/parts.tsx", "utf8")).toContain('className={badge ? "bar bar--badge" : "bar"}')
  })

  it("put the header menu at the left, 32 px after the wordmark, and the tools at the right (owner, 2026-12-24)", () => {
    expect(rule(".site-header .bar")).toContain("gap: 24px")
    expect(rule(".nav-links")).toContain("margin-left: 8px")
    expect(rule(".head-actions")).toContain("margin-left: auto")
  })

  it("let the flow lines rest on their finished frame within 5 s, the frame reduced motion shows (WCAG 2.2.2)", () => {
    const body = rule(".flow .flow-line", "(prefers-reduced-motion: no-preference)")
    const m = /animation: zy-flow ([\d.]+)s linear (\d+);/.exec(body)
    expect(m, body).not.toBeNull()
    expect(Number(m![1]) * Number(m![2])).toBeLessThanOrEqual(5)
    // the moving pattern lives only in the keyframes, so the rest frame is the fitted dashes of tools/art.mjs
    expect(body).not.toContain("stroke-dasharray")
    expect(css).not.toMatch(/\binfinite\b|\.pause\b|\.paused\b/)
  })

  it("draw the primary button flat: no shadow at rest, on focus, in any size (owner, 2026-12-23)", () => {
    expect(rule(".btn.btn-primary")).toContain("box-shadow: none")
    expect(rule(".btn.btn-primary:focus-visible")).toContain("box-shadow: none")
    expect(css).not.toMatch(/btn-primary[^{]*\{[^}]*box-shadow:(?!\s*none)/)
  })

  it("give the FAQ more room, lighter questions, no shadow, and a disclosure of about 180 ms", () => {
    expect(rule(".faq-list")).toMatch(/--dur-disclosure: 180ms;[\s\S]*gap: var\(--space-4\)/)
    expect(rule(".faq-list details")).toContain("box-shadow: none")
    expect(rule(".faq-list summary")).toContain("font: var(--weight-medium)")
    expect(css).toMatch(/details::details-content \{\s*transition:\s*block-size var\(--dur-disclosure\)/)
  })

  it("ring every focusable element the site's way, so the browser's own ring never shows", () => {
    expect(rule(".zy :focus-visible,\n.btn.ef-btn:focus-visible")).toContain("outline: 2px solid var(--text-primary)")
    expect(rule('.zy [tabindex="-1"]:focus')).toContain("outline: none")
  })

  it("keep the numbered first steps flat, so they do not look like something to press", () => {
    expect(rule(".step")).toContain("box-shadow: none")
    expect(readFileSync("components/site/pages/docs.tsx", "utf8")).not.toMatch(/<a[^>]*className="[^"]*step/)
  })

  it("place the section headings by the design-system audit of 2026-12-26", () => {
    // A: the heading stands above its list on the FAQ, compare #when, download #needs and security #limits (owner,
    // 2026-12-26), and pricing #license (chief, 2026-12-26), as above every other list
    expect(rule(".faq-intro")).toContain("grid-column: 1 / -1")
    expect(rule(".faq-list")).toContain("grid-column: 1 / span 7")
    for (const sel of [".when-copy", ".when-list", ".need-copy", ".need-list", ".limits-copy", ".limits-list", ".lic-copy", ".lic-list", ".lic-actions"]) expect(rulesFor(sel), sel).toContain("grid-column: 1 / -1")
    // B: text shorter than its picture stands at the picture's middle
    for (const sel of [".split", ".agents .grid", ".docs-split"]) expect(rulesFor(sel), sel).toContain("align-items: center")
    // F: the closing call is one head row, the actions at the right, on the row's middle
    expect(rule(".close-grid")).toContain("align-items: center")
    expect(rule(".close-actions")).toContain("justify-content: flex-end")
    expect(rule(".close-vis")).toContain("grid-column: 1 / -1")
  })

  it("give the two install cards of the second row the same height (chief, 2026-12-26)", () => {
    expect(rule(".ways")).toContain("align-items: stretch")
  })

  it("keep each home install line on one row on a phone: it scrolls in its terminal, never breaks inside a word", () => {
    expect(readFileSync("components/site/pages/home.tsx", "utf8")).toContain('<pre id="build-cmd" className="nowrap" tabIndex={0}>')
    expect(rule(".win pre.nowrap")).toContain("white-space: pre")
  })

  it("draw the header tools as the header standard: language, theme, GitHub, primary; each boxed, 44 px", () => {
    const chrome = readFileSync("components/site/chrome.tsx", "utf8")
    expect(chrome).toMatch(/<>\s*<LangLink[^>]*\/>\s*<ThemeButton[^>]*\/>\s*<a className="tool tool-icon" href=\{REPO_URL\} aria-label="GitHub" data-tip="GitHub">/)
    expect(chrome).toMatch(/<div className="head-tools">\s*<Tools[^>]*\/>\s*<Button[^>]*variant="primary"/)
    const tool = rulesFor(".head-tools .tool")
    for (const v of ["height: var(--tap-min)", "border: 1px solid var(--border-control)", "border-radius: var(--radius-md)"]) expect(tool, v).toContain(v)
    expect(rulesFor(".head-tools .tool-icon")).toContain("width: var(--tap-min)")
    expect(rulesFor(".head-tools .btn.tool-primary")).toContain("height: var(--tap-min)")
    expect(rulesFor(".head-tools")).toContain("gap: var(--space-2)")
  })

  it("animate no h1: the heading is the LCP text and stands from the first frame", () => {
    // A rule that moves or fades an h1 (by tag, by its .t-display class, or by its hero's text column) brings LCP back
    // to the end of the animation on a phone.
    const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{};]+)\{([^{}]*)\}/g)]
    const moving = rules.filter(([, , body]) => /\banimation(-name)?\s*:/.test(body)).map(([, selector]) => selector.trim())
    expect(moving.length).toBeGreaterThan(0)
    for (const selector of moving) expect(selector).not.toMatch(/\bh1\b|\.t-display\b|\.hero-text\b|\.(hero|ph)-copy\b/)
    expect(rule(".m-enter [data-enter] .enter", "(prefers-reduced-motion: no-preference)")).toContain("animation: zy-enter")
  })
})
