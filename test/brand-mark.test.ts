import { readFileSync } from "node:fs"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { BrandMark, MARK_COLOURS, MARK_FILES, MARK_PATH, MARK_PATHS, MARK_VIEWBOX, markForm } from "../components/shared/brand-mark"
import { OgCard } from "../lib/site/og-card"

const file = (path: string) => readFileSync(`public${path.split("?")[0]}`, "utf8")

// One mark, from efolusi/efolusi. The page, the social card and the files must be the same shape.
describe("the zoyya mark", () => {
  it.each(["full", "small", "tiny"] as const)("has the %s form, light and dark, with the path in the code", (form) => {
    for (const theme of ["light", "dark"] as const) {
      const svg = file(MARK_FILES[form][theme])
      expect(svg).toContain('viewBox="0 0 64 64"')
      expect(svg).toContain(`fill="${MARK_COLOURS[theme]}"`)
      expect(/ d="([^"]+)"/.exec(svg)?.[1]).toBe(MARK_PATHS[form].replace(/^M /, "M"))
    }
    expect(MARK_COLOURS).toEqual({ light: "#3C4110", dark: "#C3C88A" })
    expect(MARK_VIEWBOX).toBe("0 0 64 64")
  })

  it("has three different forms, each with the tile inset as in the full form", () => {
    expect(new Set(Object.values(MARK_PATHS)).size).toBe(3)
    for (const path of Object.values(MARK_PATHS)) expect(path).toMatch(/^M \S+ 6L/)
  })

  it.each([
    [12, "tiny"],
    [16, "tiny"],
    [17, "small"],
    [24, "small"],
    [31, "small"],
    [32, "full"],
    [240, "full"],
  ] as const)("draws at %i px the %s form", (size, form) => {
    expect(markForm(size)).toBe(form)
  })

  it("puts both files of the form in the page, light first, with the release of the logo files", () => {
    const at = (size: number) => renderToStaticMarkup(createElement(BrandMark, { size }))
    expect(at(32)).toContain(`<img class="kl-mark-light" src="/brand/zoyya-light.svg?v=2026-12-31" alt="" width="32" height="32"/>`)
    expect(at(32)).toContain(`<img class="kl-mark-dark" src="/brand/zoyya-dark.svg?v=2026-12-31" alt="" width="32" height="32"/>`)
    expect(at(24)).toContain(`<img class="kl-mark-light" src="/brand/zoyya-small-light.svg?v=2026-12-31" alt="" width="24" height="24"/>`)
    expect(at(24)).toContain(`<img class="kl-mark-dark" src="/brand/zoyya-small-dark.svg?v=2026-12-31" alt="" width="24" height="24"/>`)
    expect(at(16)).toContain(`<img class="kl-mark-light" src="/brand/zoyya-16-light.svg?v=2026-12-31" alt="" width="16" height="16"/>`)
    expect(at(16)).toContain(`<img class="kl-mark-dark" src="/brand/zoyya-16-dark.svg?v=2026-12-31" alt="" width="16" height="16"/>`)
    expect(at(32)).not.toContain("style=")
  })

  it("shows the light file on a light page and the dark file on a dark one, also without script", () => {
    const css = readFileSync("app/globals.css", "utf8").replace(/\s+/g, " ")
    expect(css).toContain(".kl-mark .kl-mark-light { display: block; }")
    expect(css).toContain('.kl-mark .kl-mark-dark, [data-theme="dark"] .kl-mark .kl-mark-light { display: none; }')
    expect(css).toContain('[data-theme="dark"] .kl-mark .kl-mark-dark { display: block; }')
    expect(css).toMatch(/@media \(prefers-color-scheme: dark\) \{ :root:not\(\[data-theme="light"\]\) \.kl-mark \.kl-mark-light \{ display: none; \} :root:not\(\[data-theme="light"\]\) \.kl-mark \.kl-mark-dark \{ display: block; \} \}/)
    // Stronger than the site sheet's image rule, which would otherwise show both (seen in the first render).
    expect(readFileSync("components/site/site.css", "utf8")).toContain(".zy img {\n  display: block;")
  })

  it("is the full form, dark, on the dark social card", () => {
    const card = renderToStaticMarkup(createElement(OgCard, { lang: "en" }))
    expect(card).toContain(`d="${MARK_PATH}"`)
    expect(card).toContain(`fill="${MARK_COLOURS.dark}"`)
  })

  it("is decorative: the name next to it says what it is", () => {
    const markup = renderToStaticMarkup(createElement(BrandMark, { size: 20 }))
    expect(markup).toContain('aria-hidden="true"')
    expect(markup.match(/alt=""/g)).toHaveLength(2)
  })
})
