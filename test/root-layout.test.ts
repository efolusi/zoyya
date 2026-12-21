import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import EnglishLayout, { metadata as englishMetadata } from "../app/(en)/layout"
import IndonesianLayout, { metadata as indonesianMetadata } from "../app/(id)/layout"
import GlobalNotFound from "../app/global-not-found"
import { COPY } from "../lib/landing/copy"
import { THEME_SCRIPT, THEME_STORAGE_KEY } from "../lib/theme"

// The site has two root layouts, one per language, so every page is prerendered with
// the right <html lang> and none needs a request to find it out. A page belongs to a
// layout by its folder: app/(en) and app/(id).
const render = (Layout: typeof EnglishLayout) =>
  renderToStaticMarkup(createElement(Layout, null, createElement("main", { id: "main" }, "x")))

describe("the root layouts", () => {
  it("write lang=en for the English layout", () => {
    expect(render(EnglishLayout)).toMatch(/^<html lang="en"[ >]/)
  })

  it("write lang=id for the Indonesian layout", () => {
    expect(render(IndonesianLayout)).toMatch(/^<html lang="id"[ >]/)
  })

  it("give Meridian's skip link in the language of the page, as the first link", () => {
    for (const [Layout, lang] of [[EnglishLayout, "en"], [IndonesianLayout, "id"]] as const) {
      const markup = render(Layout)
      expect(markup).toContain(`<a href="#main" class="ef-skip">${COPY[lang].header.skipLabel}</a>`)
      expect(markup.indexOf("ef-skip")).toBeLessThan(markup.indexOf('<main id="main"'))
    }
  })

  it("keep a page change without Meridian's cross-fade, and set Meridian's pill shape, on <html>", () => {
    // Meridian 2.12.0 fades every same-origin page change through its stylesheet alone; the site never
    // faded. data-shape="pill" gives Meridian's pressable parts their full pill corners.
    for (const markup of [render(EnglishLayout), render(IndonesianLayout), renderToStaticMarkup(createElement(GlobalNotFound))]) {
      const html = /^<html[^>]*>/.exec(markup)?.[0] ?? ""
      expect(html).toContain('data-page-transition="off"')
      expect(html).toContain('data-shape="pill"')
    }
  })

  it("describe the site in the language of the layout", () => {
    expect(englishMetadata.description).toBe(COPY.en.meta.description)
    expect(indonesianMetadata.description).toBe(COPY.id.meta.description)
  })

  it("write the 404 as a whole English document with the same skip link", () => {
    const markup = renderToStaticMarkup(createElement(GlobalNotFound))
    expect(markup).toMatch(/^<html lang="en"[ >]/)
    expect(markup).toContain(COPY.en.header.skipLabel)
    expect(markup).toContain('<main id="main"')
  })

  it("set the theme before the first paint, with the script of lib/theme.ts, first in the body", () => {
    for (const Layout of [EnglishLayout, IndonesianLayout]) {
      const markup = render(Layout)
      expect(markup).toMatch(/<body[^>]*><script>/)
      expect(markup.indexOf("<script>")).toBeLessThan(markup.indexOf("ef-skip"))
      expect(markup).toContain(THEME_SCRIPT.slice(0, 40))
    }
  })
})

describe("the theme script", () => {
  afterEach(() => vi.restoreAllMocks())

  /** Runs the script against a fake page: a stored value (or a storage that throws) and the device's theme. */
  function run(options: { stored?: string | null; throws?: boolean; dark: boolean }) {
    const attributes: Record<string, string> = {}
    const root = { setAttribute: (name: string, value: string) => void (attributes[name] = value), style: { colorScheme: "" } }
    const keys: string[] = []
    const localStorage = {
      getItem: (key: string) => {
        keys.push(key)
        if (options.throws) throw new Error("blocked")
        return options.stored ?? null
      },
    }
    const window = { matchMedia: () => ({ matches: options.dark }) }
    new Function("localStorage", "window", "document", THEME_SCRIPT)(localStorage, window, { documentElement: root })
    return { attributes, scheme: root.style.colorScheme, keys }
  }

  it("uses the stored choice over the device's, and reads the key the provider writes", () => {
    const stored = run({ stored: "light", dark: true })
    expect(stored.attributes["data-theme"]).toBe("light")
    expect(stored.scheme).toBe("light")
    expect(stored.keys).toEqual([THEME_STORAGE_KEY])
    expect(THEME_STORAGE_KEY).toBe("zoyya_theme")
    expect(run({ stored: "dark", dark: false }).attributes["data-theme"]).toBe("dark")
  })

  it("starts in the device's theme when nothing is stored, or the stored value is not a theme", () => {
    expect(run({ stored: null, dark: true }).attributes["data-theme"]).toBe("dark")
    expect(run({ stored: null, dark: false }).attributes["data-theme"]).toBe("light")
    expect(run({ stored: "system", dark: true }).attributes["data-theme"]).toBe("dark")
  })

  it("falls back to the device's theme when storage is blocked", () => {
    expect(run({ throws: true, dark: true }).attributes["data-theme"]).toBe("dark")
  })
})
