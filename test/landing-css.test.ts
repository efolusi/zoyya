import { readdirSync, readFileSync } from "node:fs"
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

  it("shows the line the program prints as a terminal of its own, in both themes, set apart by weight", () => {
    const proof = rule(css, ".kl-proof")
    expect(proof).toMatch(/background:\s*var\(--tone-cocoa-fill\)/)
    expect(proof).toMatch(/color:\s*var\(--tone-cocoa-on-fill\)/)
    expect(proof).toMatch(/font-weight:\s*700/)
    expect(proof).toMatch(/white-space:\s*pre/)
  })
})

describe("the terminal session", () => {
  it("is a terminal in both themes, on the cocoa fill, with the key line set apart by weight", () => {
    // Meridian's cocoa tone is one dark fill in both themes. --surface-brand is not: since Meridian 2.0.0
    // it is the warm band, light in the light theme, and light text on it would not be read.
    const session = rule(css, ".kl-code--session")
    // The last layer of the background is the colour itself: the covers and the shadows lie on it.
    expect(session).toMatch(/,\s*var\(--tone-cocoa-fill\);/)
    expect(session).toMatch(/color:\s*var\(--tone-cocoa-on-fill\)/)
    expect(css).not.toMatch(/--surface-brand|--text-on-brand/)
    expect(rule(css, ".kl-out--key")).toMatch(/font-weight:\s*700/)
  })

  it("keeps the accent of the headline together on one line", () => {
    expect(rule(css, ".kl-hero h1 .kl-italic")).toMatch(/white-space:\s*nowrap/)
  })
})

describe("the command lines", () => {
  it("never wrap: a wrapped command would read as a line of output", () => {
    const code = rule(css, ".kl-code")
    expect(code).toMatch(/white-space:\s*pre;/)
    expect(code).not.toMatch(/pre-wrap|break-all|break-word|anywhere/)
    expect(code).toMatch(/overflow-x:\s*auto/)
  })

  it("show a shadow at the edge where a line runs on, and cover it where nothing is left", () => {
    const session = rule(css, ".kl-code--session")
    // Two covers of the box colour that scroll with the text (local), and two shadows that stay on the box (scroll).
    expect((session.match(/\blocal\b/g) ?? []).length).toBe(2)
    expect((session.match(/\bscroll\b/g) ?? []).length).toBe(2)
    expect(session).toMatch(/rgba\(255, 255, 255, 0\.5\)/)
  })

  it("keep the clone line whole at 320 px: the box scrolls, the page does not", () => {
    // `.kl` clips sideways overflow of the page; the box takes its own scroll.
    expect(rule(css, ".kl")).toMatch(/overflow-x:\s*clip/)
    expect(rule(css, ".kl-cmd")).toMatch(/min-width:\s*0/)
  })

  it("leave the prompt out of a selection", () => {
    expect(rule(css, ".kl-prompt")).toMatch(/user-select:\s*none/)
  })

  it("show a focus ring on a code box that scrolls, since it can be focused", () => {
    expect(css).toMatch(/\.kl :where\(a, button, summary, \[tabindex="0"\]\):focus-visible\s*\{[^}]*box-shadow:[^}]*var\(--focus-ring/)
  })
})

describe("the page blocks", () => {
  it("left-align the heads of the sections, on the lines of the wrap, and centre none of them", () => {
    expect(rule(css, ".kl-head")).not.toMatch(/text-align:\s*center|margin:\s*0 auto/)
    expect(rule(css, ".kl-lede")).not.toMatch(/auto/)
    expect(rule(css, ".kl-ledger")).not.toMatch(/margin:[^;]*auto/)
  })

  it("set the questions with the title on the left and the answers on the right, and stack them on a tablet", () => {
    expect(rule(css, ".kl-faqwrap")).toMatch(/grid-template-columns:\s*minmax\(0, 5fr\) minmax\(0, 7fr\)/)
    expect(rule(mediaBlock(css, "(max-width: 1020px)"), ".kl-faqwrap")).toMatch(/minmax\(0, 1fr\)/)
  })

  it("keeps no closing band, no limits block and no text link of the band", () => {
    expect(css).not.toMatch(/kl-band|kl-limits|kl-textlink|kl-plan__head/)
  })
})

describe("the size of a control", () => {
  // The unit tests cannot measure: the real sizes were measured in headless Chromium (see the review
  // text of the change). These pin the rules that give them.
  it("is 44 px tall for the language link, the theme switch, the section links and the footer links, by real size", () => {
    expect(rule(css, ".kl-lang")).toMatch(/height:\s*44px/)
    expect(rule(css, ".kl-iconbtn")).toMatch(/width:\s*44px/)
    expect(rule(css, ".kl-iconbtn")).toMatch(/height:\s*44px/)
    expect(rule(css, ".kl-nav a")).toMatch(/height:\s*44px/)
    expect(rule(css, ".kl-flink")).toMatch(/min-height:\s*44px/)
    expect(rule(css, ".kl-flink")).toMatch(/min-width:\s*44px/)
    expect(rule(css, ".kl-header .kl-brand")).toMatch(/height:\s*44px/)
  })

  it("draws the edge of a bordered control with Meridian's control edge, which has 3:1 on the page", () => {
    // --border-default and --border-strong are hairlines for structure, under 3:1 on the page.
    expect(rule(css, ".kl-nav a")).toMatch(/border:\s*1px solid var\(--border-control\)/)
    expect(rule(css, ".kl-lang")).toMatch(/border:\s*1px solid var\(--border-control\)/)
    expect(css).toMatch(/\.kl-btn--outline\s*\{[^}]*border-color:\s*var\(--border-control\)/)
  })

  it("does not rely on a pseudo-element hit area that a measure of the box would not see", () => {
    expect(css).not.toMatch(/inset:\s*-4px/)
  })

  it("leaves no gap between the footer links but their own 44 px", () => {
    expect(rule(css, ".kl-footer ul")).toMatch(/gap:\s*0/)
  })
})

describe("the header on a phone", () => {
  const nav = mediaBlock(css, "(max-width: 760px)")
  const small = mediaBlock(css, "(max-width: 480px)")

  it("is one row at every width: it never wraps and holds the brand and the two switches", () => {
    expect(rule(css, ".kl-header__row")).toMatch(/display:\s*flex/)
    expect(css).not.toMatch(/\.kl-header__row\s*\{[^}]*flex-wrap/)
    expect(css).not.toMatch(/\.kl-nav\s*\{[^}]*order:/)
  })

  it("drops the three section links below 760 px, where they do not fit; the footer and the hero hold the same links", () => {
    expect(rule(nav, ".kl-nav")).toMatch(/display:\s*none/)
  })

  it("narrows the gutter and the gaps of the row at 480 px so the brand, the language link and the switch share 320 px", () => {
    expect(rule(small, ".kl-header__row")).toMatch(/padding-inline:\s*16px/)
    expect(rule(small, ".kl-header__row")).toMatch(/gap:\s*8px/)
  })

  it("stays sticky, at every width, now that it is one row of 64 px", () => {
    expect(rule(css, ".kl-header")).toMatch(/position:\s*sticky/)
    expect(rule(css, ".kl-header")).toMatch(/height:\s*var\(--kl-nav-h\)/)
    expect(css).not.toMatch(/position:\s*static/)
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
        expect(m[2], m[1].trim()).toMatch(/box-shadow:[^;]*var\(--focus-ring/)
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

  it("flips the ink of the mark with the theme", () => {
    expect(rule(globals, ":root")).toContain("--logo-mark: var(--brand-800)")
    expect(rule(globals, '[data-theme="dark"]')).toContain("--logo-mark: var(--brand-300)")
  })

  it("inks the mark for a dark device when no script has set the theme, as Meridian's own tokens do", () => {
    // Without JavaScript nothing sets data-theme, and Meridian's tokens follow the device's dark theme
    // under this query. The mark follows them, or it is drawn in the light ink on a dark page.
    const device = mediaBlock(globals, "(prefers-color-scheme: dark)")
    expect(rule(device, ':root:not(:where([data-theme="light"]))')).toContain("--logo-mark: var(--brand-300)")
  })

  it("colours the accent word of the headline with Meridian's accent word, which follows the theme itself", () => {
    expect(rule(css, ".kl-italic")).toMatch(/color:\s*var\(--accent-word\)/)
    expect(css).not.toMatch(/\[data-theme="dark"\] \.kl-italic/)
  })
})

describe("the tokens the site reads", () => {
  // A token Meridian renames or drops leaves a var() that resolves to nothing, and the declaration
  // silently falls back (a transition with no curve does not run). Every name read must exist.
  const meridian = "node_modules/@efolusi/meridian"
  const defined = new Set(
    [...readdirSync(`${meridian}/tokens`).map((f) => `${meridian}/tokens/${f}`), `${meridian}/components.css`, "app/globals.css", "components/features/landing/landing.css"]
      .flatMap((file) => [...readFileSync(file, "utf8").matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1])),
  )

  it.each(["app/globals.css", "components/features/landing/landing.css"])("%s reads only tokens that are defined", (file) => {
    const read = [...readFileSync(file, "utf8").matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1])
    expect(read.length).toBeGreaterThan(0)
    expect(read.filter((name) => !defined.has(name))).toEqual([])
  })
})

describe("a Meridian colour copied out of the stylesheet", () => {
  // The browser bar and the error screen of the root layout cannot read a CSS token: each holds a copy
  // of the page colour. The copies follow the installed Meridian, light and dark.
  const colors = readFileSync("node_modules/@efolusi/meridian/tokens/colors.css", "utf8")
  const block = (selector: string) => {
    const start = colors.indexOf(`${selector} {`)
    expect(start, selector).toBeGreaterThanOrEqual(0)
    return colors.slice(start, colors.indexOf("}", start))
  }
  const light = block(':root, [data-theme="light"]')
  const dark = block('[data-theme="dark"]')
  const value = (source: string, name: string): string => {
    const found = new RegExp(`${name}:\\s*([^;]+);`).exec(source)?.[1]?.trim() ?? new RegExp(`${name}:\\s*([^;]+);`).exec(light)?.[1]?.trim()
    expect(found, name).toBeDefined()
    const ref = /^var\((--[a-z0-9-]+)\)$/.exec(found ?? "")
    return ref ? value(source, ref[1]) : (found ?? "").toUpperCase()
  }
  const page = { light: value(light, "--surface-page"), dark: value(dark, "--surface-page") }

  it("is the page colour of each theme in the browser bar", async () => {
    const { siteViewport } = await import("../lib/landing/metadata")
    expect(siteViewport.themeColor).toEqual([
      { media: "(prefers-color-scheme: light)", color: page.light },
      { media: "(prefers-color-scheme: dark)", color: page.dark },
    ])
  })

  it("is the page colour of each theme on the error screen of the root layout", () => {
    const errorCss = readFileSync("app/global-error.css", "utf8")
    expect(rule(errorCss, ".ge-body").toUpperCase()).toContain(`BACKGROUND: ${page.light};`)
    expect(rule(mediaBlock(errorCss, "(prefers-color-scheme: dark)"), ".ge-body").toUpperCase()).toContain(`BACKGROUND: ${page.dark};`)
  })
})
