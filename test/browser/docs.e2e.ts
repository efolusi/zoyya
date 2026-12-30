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
  it.each(PAGES)("%s is no wider than the screen; type names never break inside a word; commands stay inside their box", async (path) => {
    const tab = await chrome.open(SITE + path, { width: 390, theme: "light" })
    try {
      const page = await tab.ev<{ wide: string[]; broken: string[]; over: string[] }>(`(() => {
        const vw = document.documentElement.clientWidth;
        const wide = [...document.querySelectorAll('main *')]
          .filter((e) => !e.closest('.table-scroll, pre') && e.getBoundingClientRect().right > vw + 1)
          .map((e) => e.tagName + '.' + e.className);
        const broken = [...document.querySelectorAll('.docs-table td code')]
          .filter((c) => c.getClientRects().length > 1)
          .map((c) => c.textContent);
        // A command line stays inside its box: it wraps there instead of running off the right edge (seen 2026-12-29
        // at 500 px). Output keeps its columns and may scroll.
        const over = [...document.querySelectorAll('.docs-cmd:not(.docs-out) pre')]
          .filter((pre) => pre.scrollWidth > pre.clientWidth + 1)
          .map((pre) => pre.innerText.slice(0, 40));
        return { wide: wide.slice(0, 5), broken, over };
      })()`)
      expect(page.wide, `${path}: elements past the right edge`).toEqual([])
      expect(page.broken, `${path}: type names on two lines`).toEqual([])
      expect(page.over, `${path}: command lines past the right edge of their box`).toEqual([])
    } finally {
      await tab.close()
    }
  })
})
