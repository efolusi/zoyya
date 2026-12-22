import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import EnglishLayout, { metadata as englishMetadata } from "../app/(en)/layout"
import IndonesianLayout, { metadata as indonesianMetadata } from "../app/(id)/layout"
import GlobalNotFound from "../app/global-not-found"
import { PAGE_META, SKIP_LABEL } from "../lib/site/meta"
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
      expect(markup).toContain(`<a href="#main" class="ef-skip skip-link">${SKIP_LABEL[lang]}</a>`)
      expect(markup.indexOf("ef-skip")).toBeLessThan(markup.indexOf('<main id="main"'))
    }
  })

  it("keep a page change without Meridian's cross-fade on <html>", () => {
    // Meridian fades every same-origin page change through its stylesheet alone; the site never faded.
    for (const markup of [render(EnglishLayout), render(IndonesianLayout), renderToStaticMarkup(createElement(GlobalNotFound))]) {
      const html = /^<html[^>]*>/.exec(markup)?.[0] ?? ""
      expect(html).toContain('data-page-transition="off"')
    }
  })

  it("describe the site in the language of the layout", () => {
    expect(englishMetadata.description).toBe(PAGE_META.home.en.description)
    expect(indonesianMetadata.description).toBe(PAGE_META.home.id.description)
  })

  it("write the 404 as a whole English document with the same skip link", () => {
    const markup = renderToStaticMarkup(createElement(GlobalNotFound))
    expect(markup).toMatch(/^<html lang="en"[ >]/)
    expect(markup).toContain(SKIP_LABEL.en)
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
    const classes: string[] = []
    const root = {
      setAttribute: (name: string, value: string) => void (attributes[name] = value),
      style: { colorScheme: "" },
      classList: { add: (...names: string[]) => void classes.push(...names) },
    }
    const keys: string[] = []
    const localStorage = {
      getItem: (key: string) => {
        keys.push(key)
        if (options.throws) throw new Error("blocked")
        return options.stored ?? null
      },
    }
    const window = { matchMedia: () => ({ matches: options.dark }) }
    const later: string[] = []
    const setTimeout = (fn: () => void) => void later.push(String(fn))
    new Function("localStorage", "window", "document", "setTimeout", THEME_SCRIPT)(localStorage, window, { documentElement: root }, setTimeout)
    return { attributes, scheme: root.style.colorScheme, keys, classes, later }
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

  it("marks <html> for the hero entrance and the moments, and shows everything after 2.5 s", () => {
    const result = run({ stored: null, dark: false })
    expect(result.classes).toEqual(["m-enter", "mo-js"])
    expect(result.later.join("")).toContain("mo-safe")
    expect(THEME_SCRIPT).toContain("},2500)")
  })
})
