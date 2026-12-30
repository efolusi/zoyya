import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { LANGS, otherLang, pathOf, switchPath } from "../../lib/site/i18n"
import { Chrome, type Tab } from "./chrome"

// The header is Meridian's SiteHeader (2.21.0), which tests its own order, sizes, tooltips and phone menu. This
// reads what the site gives it, and what a keyboard meets on it: the links, the tools and their names, the phone
// menu by keyboard, and one whole focus ring on every header control, at 1440 and 390, both languages and themes.

const SITE = process.env.SITE_URL
if (!SITE) throw new Error("SITE_URL is not set: start the built site (next start) and point SITE_URL at it")

const THEMES = ["light", "dark"] as const
const NAMES = {
  en: { nav: ["Product", "Pricing", "Compare", "Docs"], skip: "Skip to content", lang: "Bahasa Indonesia (ID)", dl: "Download", open: "Open menu", close: "Close menu", home: "Zoyya home" },
  id: { nav: ["Produk", "Harga", "Perbandingan", "Dokumentasi"], skip: "Lewati ke konten", lang: "English (EN)", dl: "Unduh", open: "Buka menu", close: "Tutup menu", home: "Beranda Zoyya" },
}

let chrome: Chrome
beforeAll(async () => {
  chrome = await Chrome.start()
})
afterAll(async () => {
  await chrome?.stop()
})

const KEYS = { Enter: { code: "Enter", vk: 13, text: "\r" }, Tab: { code: "Tab", vk: 9, text: "" }, Escape: { code: "Escape", vk: 27, text: "" } }
async function press(tab: Tab, key: keyof typeof KEYS) {
  const k = KEYS[key]
  await tab.send("Input.dispatchKeyEvent", { type: "keyDown", key, code: k.code, windowsVirtualKeyCode: k.vk, ...(k.text ? { text: k.text } : {}) })
  await tab.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: k.code, windowsVirtualKeyCode: k.vk })
  await new Promise((r) => setTimeout(r, 60))
}

/**
 * The focused element, and whether its ring is whole: the ring (box-shadow or outline) reaches out past the box, and
 * no ancestor that clips (overflow other than visible) cuts into that reach.
 */
const FOCUSED = `(() => {
  const e = document.activeElement
  if (!e || e === document.body) return null
  const cs = getComputedStyle(e)
  const shadow = cs.boxShadow !== 'none' ? Math.max(0, ...[...cs.boxShadow.matchAll(/(-?[\\d.]+)px\\s+(-?[\\d.]+)px\\s+(-?[\\d.]+)px\\s+(-?[\\d.]+)px/g)].map((m) => +m[4])) : 0
  // a transparent outline is the forced-colours fallback, not a ring people see
  const outline = cs.outlineStyle !== 'none' && !/transparent|rgba\\([^)]*,\\s*0\\)$/.test(cs.outlineColor) ? parseFloat(cs.outlineWidth) + parseFloat(cs.outlineOffset) : 0
  const reach = Math.max(shadow, outline)
  const r = e.getBoundingClientRect()
  const cuts = []
  for (let a = e.parentElement; a && a !== document.documentElement; a = a.parentElement) {
    const s = getComputedStyle(a)
    if (s.overflowX === 'visible' && s.overflowY === 'visible' && s.clipPath === 'none') continue
    const b = a.getBoundingClientRect()
    const side = []
    if (r.top - reach < b.top - 0.5) side.push('top')
    if (r.bottom + reach > b.bottom + 0.5) side.push('bottom')
    if (r.left - reach < b.left - 0.5) side.push('left')
    if (r.right + reach > b.right + 0.5) side.push('right')
    if (side.length) cuts.push((a.className || a.tagName) + ': ' + side.join(' '))
  }
  const name = e.getAttribute('aria-label') || e.textContent.trim().replace(/\\s+/g, ' ')
  return { name, reach, rings: (shadow > 0 ? 1 : 0) + (outline > 0 ? 1 : 0), cuts, x: r.x, y: r.y, w: r.width, h: r.height }
})()`
type Focused = { name: string; reach: number; rings: number; cuts: string[]; x: number; y: number; w: number; h: number } | null

describe("the header", () => {
  for (const lang of LANGS)
    for (const theme of THEMES)
      it(`${lang} ${theme} 1440: the links, the tools, and one whole ring on each by Tab`, async () => {
        const N = NAMES[lang]
        const tab = await chrome.open(SITE + pathOf(lang, "pricing"), { width: 1440, theme })
        try {
          const info = await tab.ev<{ nav: string[]; hrefs: string[]; current: string | null; lang: string | null; langHref: string | null; gh: string | null; dl: string; brand: string | null }>(`(() => {
            const bar = document.querySelector('.ef-site-header__inner')
            const nav = [...bar.querySelectorAll('.ef-site-header__nav a')]
            return {
              nav: nav.map((a) => a.textContent.trim()), hrefs: nav.map((a) => a.getAttribute('href')),
              current: bar.querySelector('[aria-current="page"]')?.textContent.trim() ?? null,
              lang: bar.querySelector('a[hreflang]')?.getAttribute('aria-label') ?? null,
              langHref: bar.querySelector('a[hreflang]')?.getAttribute('href') ?? null,
              gh: bar.querySelector('a[href*="github.com"]')?.getAttribute('aria-label') ?? null,
              dl: bar.querySelector('.ef-header-tools__primary')?.textContent.trim() ?? '',
              brand: bar.querySelector('.ef-site-header__brand')?.getAttribute('aria-label') ?? null,
            }
          })()`)
          expect(info.nav).toEqual(N.nav)
          expect(info.hrefs).toEqual((["home", "pricing", "compare", "docs"] as const).map((p) => pathOf(lang, p)))
          expect(info.current).toBe(N.nav[1])
          expect(info.lang).toBe(N.lang)
          expect(info.langHref).toBe(switchPath(otherLang(lang), pathOf(otherLang(lang), "pricing")))
          expect(info.gh).toBe("GitHub")
          expect(info.dl).toBe(N.dl)
          expect(info.brand).toBe(N.home)
          // Tab from the top: the skip link, the brand, four links, language, theme, GitHub, Download
          const seen: Focused[] = []
          for (let i = 0; i < 10; i++) {
            await press(tab, "Tab")
            seen.push(await tab.ev<Focused>(FOCUSED))
          }
          expect(seen[0]?.name).toBe(N.skip)
          expect(seen.map((f) => f?.name).slice(1)).toEqual([N.home, ...N.nav, N.lang, expect.any(String), "GitHub", N.dl])
          for (const f of seen) {
            expect(f!.rings, `${f!.name}: rings`).toBe(1)
            expect(f!.cuts, `${f!.name}: the ring is cut`).toEqual([])
          }
        } finally {
          await tab.close()
        }
      })

  for (const lang of LANGS)
    for (const theme of THEMES)
      it(`${lang} ${theme} 390: the phone menu by keyboard, one whole ring on each control in it`, async () => {
        const N = NAMES[lang]
        const tab = await chrome.open(SITE + pathOf(lang, "home"), { width: 390, theme })
        try {
          await tab.ev("document.querySelector('.ef-site-header__menu').focus({ focusVisible: true })")
          expect((await tab.ev<Focused>(FOCUSED))?.name).toBe(N.open)
          await press(tab, "Enter")
          const menu = await tab.ev<{ expanded: string | null; label: string | null }>(`(() => { const b = document.querySelector('.ef-site-header__menu'); return { expanded: b.getAttribute('aria-expanded'), label: b.getAttribute('aria-label') } })()`)
          expect(menu).toEqual({ expanded: "true", label: N.close })
          const seen: Focused[] = [await tab.ev<Focused>(FOCUSED)]
          for (let i = 0; i < 7; i++) {
            await press(tab, "Tab")
            seen.push(await tab.ev<Focused>(FOCUSED))
          }
          expect(seen.map((f) => f?.name)).toEqual([...N.nav, N.dl, N.lang, expect.any(String), "GitHub"])
          for (const f of seen) {
            expect(f!.rings, `${f!.name}: rings`).toBe(1)
            expect(f!.cuts, `${f!.name}: the ring is cut`).toEqual([])
          }
          await press(tab, "Escape")
          const closed = await tab.ev<{ expanded: string | null; onButton: boolean }>(`(() => { const b = document.querySelector('.ef-site-header__menu'); return { expanded: b.getAttribute('aria-expanded'), onButton: document.activeElement === b } })()`)
          expect(closed).toEqual({ expanded: "false", onButton: true })
        } finally {
          await tab.close()
        }
      })
})
