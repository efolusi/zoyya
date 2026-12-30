import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { LANGS, PAGES, pathOf } from "../../lib/site/i18n"
import { Chrome } from "./chrome"

// The home page in a browser: the hero's height and the rest of the flow lines.
//
// The first screen of the home page on a tall window. The hero filled the whole window height, so at 1440x1300
// and 2560x1440 hundreds of pixels stood empty between its content and the next section. Its height is capped
// (site.css, .hero), so the space under the hero's content stays that of the approved design.

const SITE = process.env.SITE_URL
if (!SITE) throw new Error("SITE_URL is not set: start the built site (next start) and point SITE_URL at it")

let chrome: Chrome
beforeAll(async () => {
  chrome = await Chrome.start()
})
afterAll(async () => {
  await chrome?.stop()
})

describe("the hero of the home page", () => {
  for (const [width, height] of [[1440, 1300], [2560, 1440], [1440, 900]])
    it(`leaves little empty space under its content at ${width}x${height}`, async () => {
      for (const lang of LANGS) {
        const tab = await chrome.open(SITE + pathOf(lang, "home"), { width, height, theme: "light" })
        try {
          const gap = await tab.ev<number>(`(() => {
            const hero = document.querySelector('.hero');
            const content = [...hero.children].map((e) => e.getBoundingClientRect().bottom);
            const next = hero.nextElementSibling.getBoundingClientRect().top;
            return Math.round(next - Math.max(...content));
          })()`)
          // the padding under the content is 80px; centring in the capped height may add some above and below it
          expect(gap, `${pathOf(lang, "home")} ${width}x${height}`).toBeLessThanOrEqual(240)
        } finally {
          await tab.close()
        }
      }
    })
})

// Per the design system, no button starts or pauses motion. The flow lines come to rest on their finished frame within
// 5 s, play again on focus, and under reduced motion show that frame from the start.
const RUNNING = `document.getAnimations().filter((a) => a.effect?.target?.classList?.contains('flow-line') && a.playState === 'running').length`

describe("the flow lines of the home page", () => {
  it("come to rest within 5 s, and play again when the focus comes into their section", async () => {
    for (const lang of LANGS) {
      const tab = await chrome.open(SITE + pathOf(lang, "home"), { width: 1440, theme: "dark", motion: true })
      try {
        expect(await tab.ev<number>(RUNNING), `${lang}: nothing flows at the start`).toBeGreaterThan(0)
        await new Promise((r) => setTimeout(r, 5200))
        expect(await tab.ev<number>(RUNNING), `${lang}: still flowing after 5 s`).toBe(0)
        expect(await tab.ev<number>("document.querySelectorAll('.pause, [aria-pressed]').length")).toBe(0)
        await tab.ev("document.querySelector('.hero a, .hero button').focus()")
        expect(await tab.ev<number>(RUNNING), `${lang}: focus did not replay`).toBeGreaterThan(0)
      } finally {
        await tab.close()
      }
    }
  })

  it("show the finished frame at once under reduced motion", async () => {
    const tab = await chrome.open(SITE + pathOf("en", "home"), { width: 1440, theme: "light" })
    try {
      expect(await tab.ev<number>(RUNNING)).toBe(0)
      expect(await tab.ev<string>("getComputedStyle(document.querySelector('.flow-line')).strokeDashoffset")).toMatch(/^0(px)?$/)
    } finally {
      await tab.close()
    }
  })
})

// Per the shared header standard, the header menu stands at the left, 32 px after the wordmark, the tools at the right; on every
// page, both languages and themes, no part of the header touches another.
describe("the header", () => {
  it("has the menu 32 px after the wordmark and no part touching another", async () => {
    for (const lang of LANGS)
      for (const theme of ["light", "dark"] as const)
        for (const width of [1440, 1024, 820])
          for (const page of PAGES) {
            const tab = await chrome.open(SITE + pathOf(lang, page), { width, theme })
            try {
              const r = await tab.ev<{ gap: number | null; touch: string[] }>(`(() => {
                const bar = document.querySelector('.ef-site-header__inner');
                const parts = [...bar.querySelectorAll('.ef-site-header__brand, .ef-site-header__link, .ef-site-header__inner > .ef-header-tools > *')].filter((e) => getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().width > 0);
                const rs = parts.map((e) => e.getBoundingClientRect());
                const touch = [];
                rs.forEach((a, i) => rs.forEach((b, j) => { if (j > i && a.left < b.right + 4 && b.left < a.right + 4 && a.top < b.bottom && b.top < a.bottom) touch.push((parts[i].textContent || parts[i].className).trim() + ' / ' + (parts[j].textContent || parts[j].className).trim()) }));
                const nav = bar.querySelector('.ef-site-header__nav');
                const shown = nav && getComputedStyle(nav).display !== 'none';
                return { gap: shown ? Math.round(nav.getBoundingClientRect().left - bar.querySelector('.ef-site-header__brand').getBoundingClientRect().right) : null, touch };
              })()`)
              const where = `${pathOf(lang, page)} ${width}px ${theme}`
              expect(r.touch, where).toEqual([])
              if (width >= 1000) expect(r.gap, where).toBe(32)
            } finally {
              await tab.close()
            }
          }
  })
})

// Seen 2026-12-26 at 390: the closing call kept its two columns, the terminal was about 145 px wide and its Copy
// button covered its title. On a phone the terminal and the picture each take the whole width, one above the other.
describe("the closing call on a phone", () => {
  it("stacks the terminal above the picture, each as wide as the section", async () => {
    for (const lang of LANGS) {
      const tab = await chrome.open(SITE + pathOf(lang, "home"), { width: 390, theme: "light" })
      try {
        const r = await tab.ev<{ vis: number; win: number; pic: number; below: boolean }>(`(() => {
          const v = document.querySelector('#start .close-vis').getBoundingClientRect();
          const w = document.querySelector('#start .close-vis .win').getBoundingClientRect();
          const p = document.querySelector('#start .close-vis .pic').getBoundingClientRect();
          return { vis: Math.round(v.width), win: Math.round(w.width), pic: Math.round(p.width), below: p.top >= w.bottom };
        })()`)
        expect(r.win, `${lang}: terminal width`).toBe(r.vis)
        expect(r.pic, `${lang}: picture width`).toBe(r.vis)
        expect(r.below, `${lang}: picture below the terminal`).toBe(true)
      } finally {
        await tab.close()
      }
    }
  })
})
