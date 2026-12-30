import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { Chrome } from "./chrome"

// The pages below /docs at 390 px. Seen 2026-12-26 on the first render: the article was wider than the screen, so
// text, flag tables and Copy buttons were cut off on the right, and `string` broke as `stri`/`ng` in a flag table.

const SITE = process.env.SITE_URL
if (!SITE) throw new Error("SITE_URL is not set: start the built site (next start) and point SITE_URL at it")

let chrome: Chrome
beforeAll(async () => {
  chrome = await Chrome.start()
})
afterAll(async () => {
  await chrome?.stop()
})

const PAGES = ["/en/docs", "/id/docs", "/en/docs/guides/first-use", "/id/docs/guides/first-use", "/en/docs/commands/rule-create", "/id/docs/commands/rule-create", "/id/docs/guides/install"]

describe("the docs pages at 390", () => {
  it.each(PAGES)("%s is no wider than the screen; type names and commands never break inside a word", async (path) => {
    const tab = await chrome.open(SITE + path, { width: 390, theme: "light" })
    try {
      const page = await tab.ev<{ wide: string[]; broken: string[]; wrapped: string[] }>(`(() => {
        const vw = document.documentElement.clientWidth;
        const wide = [...document.querySelectorAll('main *')]
          .filter((e) => !e.closest('.table-scroll, pre') && e.getBoundingClientRect().right > vw + 1)
          .map((e) => e.tagName + '.' + e.className);
        const broken = [...document.querySelectorAll('.docs-table td code')]
          .filter((c) => c.getClientRects().length > 1)
          .map((c) => c.textContent);
        // A command block keeps each line on one row: it scrolls inside its own box instead.
        const wrapped = [...document.querySelectorAll('.docs-cmd pre')].filter((pre) => {
          const cs = getComputedStyle(pre);
          const rows = Math.round((pre.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)) / parseFloat(cs.lineHeight));
          return rows > pre.innerText.trimEnd().split('\\n').length;
        }).map((pre) => pre.innerText.slice(0, 40));
        return { wide: wide.slice(0, 5), broken, wrapped };
      })()`)
      expect(page.wide, `${path}: elements past the right edge`).toEqual([])
      expect(page.broken, `${path}: type names on two lines`).toEqual([])
      expect(page.wrapped, `${path}: command blocks that wrap`).toEqual([])
    } finally {
      await tab.close()
    }
  })
})
