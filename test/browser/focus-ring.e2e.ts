import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { LANGS, PAGES, pathOf } from "../../lib/site/i18n"
import { Chrome } from "./chrome"

// Two things, in both themes. (1) The ring colour token a focused control resolves (--focus-ring-color, which
// Meridian's --focus-ring box-shadow draws) is Zoyya's olive, within 20 degrees of --accent, not the Efolusi
// copper Meridian falls back to; the site's own outline covers that box-shadow today, so this guards the token.
// (2) The ring people see is the site's outline (the approved look): its drawn colour has 3:1 or more on the page.

const SITE = process.env.SITE_URL
if (!SITE) throw new Error("SITE_URL is not set: start the built site (next start) and point SITE_URL at it")

let chrome: Chrome
beforeAll(async () => {
  chrome = await Chrome.start()
})
afterAll(async () => {
  await chrome?.stop()
})

type Ring = { ring: string; outline: string; width: string; accent: string; page: string } | null

// Focuses a link and reads the ring colour it resolves (--focus-ring-color), the accent and the page as rgb().
const READ = `(() => {
  const probe = (v) => { const d = document.createElement("i"); d.style.color = v; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c }
  const root = getComputedStyle(document.documentElement)
  const el = document.querySelector("main a[href], footer a[href]")
  if (!el) return null
  el.focus({ focusVisible: true })
  const cs = getComputedStyle(el)
  return { ring: probe(cs.getPropertyValue("--focus-ring-color")), outline: cs.outlineColor, width: cs.outlineWidth, accent: probe(root.getPropertyValue("--accent")), page: getComputedStyle(document.body).backgroundColor }
})()`

const rgb = (s: string) => (s.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number)
function hue([r, g, b]: number[]) {
  const [R, G, B] = [r / 255, g / 255, b / 255]
  const max = Math.max(R, G, B), min = Math.min(R, G, B), d = max - min
  if (d === 0) return 0
  const h = max === R ? ((G - B) / d) % 6 : max === G ? (B - R) / d + 2 : (R - G) / d + 4
  return (h * 60 + 360) % 360
}
function luminance(c: number[]) {
  const [r, g, b] = c.map((v) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: number[], b: number[]) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

describe("focus ring", () => {
  it("token is olive (within 20 degrees of --accent); the drawn outline has 3:1 or more on the page; both themes", async () => {
    const bad: string[] = []
    let seen = 0
    for (const lang of LANGS)
      for (const page of PAGES)
        for (const theme of ["light", "dark"] as const) {
          const path = pathOf(lang, page)
          const tab = await chrome.open(SITE + path, { width: 1440, theme })
          try {
            const r = await tab.ev<Ring>(READ)
            if (!r || !r.ring) {
              bad.push(`${path} ${theme}: no ring`)
              continue
            }
            seen++
            const ring = rgb(r.ring), accent = rgb(r.accent), bg = rgb(r.page)
            const dh = Math.abs(hue(ring) - hue(accent))
            const off = Math.min(dh, 360 - dh)
            const ratio = contrast(ring, bg)
            if (off > 20) bad.push(`${path} ${theme}: ring ${r.ring} is ${off.toFixed(0)} degrees from --accent ${r.accent}`)
            if (ratio < 3) bad.push(`${path} ${theme}: ring ${r.ring} on ${r.page} is ${ratio.toFixed(2)}:1`)
            const drawn = contrast(rgb(r.outline), bg)
            if (parseFloat(r.width) < 2) bad.push(`${path} ${theme}: the drawn outline is ${r.width}, not 2px`)
            if (drawn < 3) bad.push(`${path} ${theme}: the drawn outline ${r.outline} on ${r.page} is ${drawn.toFixed(2)}:1`)
          } finally {
            await tab.close()
          }
        }
    expect(bad).toEqual([])
    expect(seen).toBeGreaterThan(0)
  })
})
