import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { NOT_FOUND_TITLE } from "../../lib/seo/not-found"
import { NOTICE } from "../../lib/site/meta"
import { LANGS } from "../../lib/site/i18n"
import { Chrome, type Tab } from "./chrome"

// What the newcomer walk of 2026-12-29 found in a browser, read again on the build. The walk used 500 and 1440 px
// with the scrollbars hidden, as this Chrome does: the compare table and the flag table of rule create cut at the
// right edge, the curl and gh lines running off their box, the lines of the command index stopping short of its
// edge, and the 404 under /id in English.

const SITE = process.env.SITE_URL
if (!SITE) throw new Error("SITE_URL is not set: start the built site (next start) and point SITE_URL at it")

let chrome: Chrome
beforeAll(async () => {
  chrome = await Chrome.start()
})
afterAll(async () => {
  await chrome?.stop()
})

async function at<T>(path: string, width: number, f: (tab: Tab) => Promise<T>): Promise<T> {
  const tab = await chrome.open(SITE + path, { width, theme: "light" })
  try {
    return await f(tab)
  } finally {
    await tab.close()
  }
}

/** The cells of a table that are hidden, collapsed or past the right edge of its box, and how far the box scrolls. */
const CELLS = (box: string) => `(() => {
  const box = document.querySelector('${box}');
  if (!box) return { n: 0, over: 0, cut: ['no box ${box}'] };
  const edge = box.getBoundingClientRect().right;
  const cells = [...box.querySelectorAll('tbody th, tbody td')];
  const cut = cells
    .filter((c) => !c.getClientRects().length || c.getBoundingClientRect().width < 16 || c.getBoundingClientRect().right > edge + 0.5)
    .map((c) => c.textContent.trim().slice(0, 40));
  return { n: cells.length, over: box.scrollWidth - box.clientWidth, cut };
})()`

for (const width of [500, 390])
  describe(`at ${width} px`, () => {
    it("shows each firewall's answer of the comparison whole, inside the box", async () => {
      for (const lang of LANGS)
        await at(`/${lang}/compare`, width, async (tab) => {
          const r = await tab.ev<{ n: number; over: number; cut: string[] }>(CELLS("#facts .table-scroll"))
          expect(r.n, lang).toBe(8 * 4)
          expect(r.over, `${lang}: the table scrolls sideways`).toBeLessThanOrEqual(0)
          expect(r.cut, `${lang}: cells cut or out of view`).toEqual([])
        })
    })

    it("shows the flag table of rule create whole, inside its box", async () => {
      for (const lang of LANGS)
        await at(`/${lang}/docs/commands/rule-create`, width, async (tab) => {
          const r = await tab.ev<{ n: number; over: number; cut: string[] }>(CELLS(".docs-flags"))
          expect(r.n, lang).toBeGreaterThan(20)
          expect(r.over, `${lang}: the table scrolls sideways`).toBeLessThanOrEqual(0)
          expect(r.cut, `${lang}: cells cut or out of view`).toEqual([])
        })
    })

    it("keeps every command line inside its box", async () => {
      for (const path of ["/en", "/id", "/en/download", "/id/download", "/en/docs/guides/first-use", "/id/docs/guides/install"])
        await at(path, width, async (tab) => {
          const r = await tab.ev<{ n: number; over: string[] }>(`(() => {
            const pres = [...document.querySelectorAll('.win pre.cmd, .docs-cmd:not(.docs-out) pre')].filter((p) => p.getClientRects().length);
            return { n: pres.length, over: pres.filter((p) => p.scrollWidth > p.clientWidth + 1).map((p) => p.innerText.slice(0, 60)) };
          })()`)
          expect(r.n, path).toBeGreaterThan(0)
          expect(r.over, `${path}: command lines past the right edge of their box`).toEqual([])
        })
    })
  })

describe("the command index at 1440 px", () => {
  it("draws each line between two rows to the edges of its box", async () => {
    for (const lang of LANGS)
      await at(`/${lang}/docs/commands`, 1440, async (tab) => {
        const r = await tab.ev<{ n: number; short: string[] }>(`(() => {
          const short = []; let n = 0;
          for (const ul of document.querySelectorAll('.docs-index')) {
            const box = ul.getBoundingClientRect(), cs = getComputedStyle(ul);
            const left = box.left + parseFloat(cs.borderLeftWidth), right = box.right - parseFloat(cs.borderRightWidth);
            for (const li of ul.children) {
              n++;
              const r = li.getBoundingClientRect();
              if (Math.abs(r.left - left) > 1 || Math.abs(r.right - right) > 1) short.push(li.textContent.trim().slice(0, 30) + ': ' + (right - r.right).toFixed(0) + ' px short');
            }
          }
          return { n, short };
        })()`)
        expect(r.n, lang).toBeGreaterThan(20)
        expect(r.short, lang).toEqual([])
      })
  })
})

describe("the 404 of each language", () => {
  // `next start` serves these ordinary pages with 200; the Worker answers them, and every path under /en or /id
  // that is not a page, with 404 (test/lang-route.test.ts). Here: the page itself, in its language, not indexed.
  it("is a page in that language only, in its own layout", async () => {
    for (const lang of LANGS) {
      const other = lang === "en" ? "id" : "en"
      const response = await fetch(`${SITE}/${lang}/missing`)
      const html = await response.text()
      expect(html, lang).toMatch(new RegExp(`<html lang="${lang}"[ >]`))
      expect(html, lang).toContain(NOTICE[lang].notFound.title)
      expect(html, lang).not.toContain(NOTICE[other].notFound.title)
      expect(html, lang).toContain(`<title>${NOT_FOUND_TITLE[lang]}</title>`)
      expect(html, lang).toMatch(/<meta name="robots" content="noindex"/)
    }
  })
})
