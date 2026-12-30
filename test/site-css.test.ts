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
    // one component sheet: the header's (it brings SiteHeaderTools, ThemeToggle, Button and SkipLink)
    expect([...globals.matchAll(/@import "@efolusi\/meridian\/(tokens\/|[a-z]+\/[A-Z])[^"]*"/g)].map((m) => m[0])).toEqual([
      `@import "@efolusi/meridian/marketing/SiteHeader.css"`,
    ])
  })

  it("leave the one ring of the header and the skip link to Meridian's sheet (one ring per control)", () => {
    expect(css).not.toMatch(/\.skip-link|\.ef-skip\s*[{:,]|\.ef-site-header[^*]*\{/)
  })

  it("scroll without smoothing, as the approved design does, so a Tab lands on a control already in view", () => {
    expect(globals + css).not.toMatch(/scroll-behavior:\s*smooth/)
  })

  it("ring the comparison table, which takes the focus so a keyboard can scroll it", () => {
    expect(rule(".table-scroll:focus-visible")).toContain("outline: 2px solid var(--text-primary)")
  })


  it("let a code bar with a badge wrap on a phone, so the file name is not covered", () => {
    expect(rule(".win .bar.bar--badge", "(max-width: 760px)")).toContain("flex-wrap: wrap")
    expect(readFileSync("components/site/parts.tsx", "utf8")).toContain('className={badge ? "bar bar--badge" : "bar"}')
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

  it("draw the primary button flat: no shadow at rest, on focus, in any size", () => {
    expect(rule(".btn.btn-primary")).toContain("box-shadow: none")
    expect(rule(".btn.btn-primary:focus-visible")).toContain("box-shadow: none")
    expect(css).not.toMatch(/btn-primary[^{]*\{[^}]*box-shadow:(?!\s*none)/)
  })

  it("draw the edge of an outline button at 3:1 against the page: Meridian's edge for a control", () => {
    expect(rule(".btn.btn-secondary")).toContain("border-color: var(--border-control)")
  })

  it("give the FAQ more room, lighter questions, no shadow, and a disclosure of about 180 ms", () => {
    expect(rule(".faq-list")).toMatch(/--dur-disclosure: 180ms;[\s\S]*gap: var\(--space-4\)/)
    expect(rule(".faq-list details")).toContain("box-shadow: none")
    expect(rule(".faq-list summary")).toContain("font: var(--weight-medium)")
    expect(css).toMatch(/details::details-content \{\s*transition:\s*block-size var\(--dur-disclosure\)/)
  })

  it("ring every focusable element the site's way, so the browser's own ring never shows", () => {
    expect(rule(".zy :focus-visible:not(.ef-site-header *, .ef-skip),\n.btn.ef-btn:focus-visible:not(.ef-site-header *)")).toContain("outline: 2px solid var(--text-primary)")
    expect(rule('.zy [tabindex="-1"]:focus')).toContain("outline: none")
  })

  it("keep the numbered first steps flat, so they do not look like something to press", () => {
    expect(rule(".step")).toContain("box-shadow: none")
    expect(readFileSync("components/site/pages/docs.tsx", "utf8")).not.toMatch(/<a[^>]*className="[^"]*step/)
  })

  it("place the section headings by the design-system audit of 2026-12-26", () => {
    // A: the heading stands above its list on the FAQ, compare #when, download #needs and security #limits, and
    // pricing #license, as above every other list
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

  it("give the two install cards of the second row the same height", () => {
    expect(rule(".ways")).toContain("align-items: stretch")
  })

  it("keep each command line inside its terminal on a phone: it wraps, the wrapped part indented under its line", () => {
    // Seen 2026-12-29 at 500 px: the curl and gh lines ran off the right edge of the box (they scrolled, unseen).
    for (const [file, id] of [["components/site/pages/home.tsx", "build-cmd"], ["components/site/pages/download.tsx", "src-cmd"], ["components/site/install-tabs.tsx", "pkg-cmd"]])
      expect(readFileSync(file, "utf8"), file).toContain(`<pre id="${id}" className="cmd" tabIndex={0}`)
    const cmd = rule(".win pre.cmd")
    expect(cmd).toContain("white-space: pre-wrap")
    expect(cmd).toContain("overflow-wrap: anywhere")
    expect(cmd).toContain("text-indent: 2ch hanging each-line")
    expect(css).not.toMatch(/\.nowrap\b/)
  })

  it("draw the header as Meridian's SiteHeader, its tools as data: language, theme, GitHub, Download", () => {
    const chrome = readFileSync("components/site/chrome.tsx", "utf8")
    expect(chrome).toContain('import { SiteHeader } from "@efolusi/meridian/marketing/SiteHeader.js"')
    expect(chrome).toMatch(/tools=\{\{\s*language: \{[^}]+\},\s*github: REPO_URL,\s*primary: \{[^}]+\},\s*\}\}/)
    // the default fold, 859 px, is this site's switch width
    expect(chrome).not.toMatch(/\bfold=/)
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
