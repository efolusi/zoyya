import { readFileSync } from "node:fs"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { BrandMark, MARK_COLOURS, MARK_FILES, MARK_PATH, MARK_VIEWBOX } from "../components/shared/brand-mark"
import { OgCard } from "../lib/site/og-card"

const file = (path: string) => readFileSync(`public${path}`, "utf8")

// One mark, from efolusi/efolusi. The page, the social card and the files must be the same shape.
describe("the zoyya mark", () => {
  it("is the olive mark of efolusi/efolusi, light and dark, with the path the social card draws", () => {
    for (const theme of ["light", "dark"] as const) {
      const svg = file(MARK_FILES[theme])
      expect(svg).toContain('viewBox="0 0 64 64"')
      expect(svg).toContain(`fill="${MARK_COLOURS[theme]}"`)
      expect(/ d="([^"]+)"/.exec(svg)?.[1]).toBe(MARK_PATH)
    }
    expect(MARK_COLOURS).toEqual({ light: "#545A2A", dark: "#C3C88A" })
    expect(MARK_VIEWBOX).toBe("0 0 64 64")
  })

  it("puts both files in the page, light first, so the theme can show one before any script runs", () => {
    const markup = renderToStaticMarkup(createElement(BrandMark, { size: 32 }))
    expect(markup).toContain(`<img class="kl-mark-light" src="/brand/zoyya-light.svg" alt="" width="32" height="32"/>`)
    expect(markup).toContain(`<img class="kl-mark-dark" src="/brand/zoyya-dark.svg" alt="" width="32" height="32"/>`)
    expect(markup).not.toContain("style=")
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

  it("is the dark form on the dark social card", () => {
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
