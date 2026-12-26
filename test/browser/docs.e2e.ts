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

const PAGES = ["/docs", "/id/docs", "/docs/guides/first-use", "/id/docs/guides/first-use", "/docs/commands/rule-create", "/id/docs/commands/rule-create"]

describe("the docs pages at 390", () => {
  it.each(PAGES)("%s is no wider than the screen, and a type name stays on one line", async (path) => {
    const tab = await chrome.open(SITE + path, { width: 390, theme: "light" })
    try {
      const page = await tab.ev<{ over: number; wide: string[]; broken: string[] }>(`(() => {
        const vw = document.documentElement.clientWidth;
        const wide = [...document.querySelectorAll('main *')]
          .filter((e) => !e.closest('.table-scroll, pre') && e.getBoundingClientRect().right > vw + 1)
          .map((e) => e.tagName + '.' + e.className);
        const broken = [...document.querySelectorAll('.docs-table td code')]
          .filter((c) => c.getClientRects().length > 1)
          .map((c) => c.textContent);
        return { over: document.documentElement.scrollWidth - vw, wide: wide.slice(0, 5), broken };
      })()`)
      expect(page.over, `${path}: ${page.wide.join(", ")}`).toBeLessThanOrEqual(0)
      expect(page.wide).toEqual([])
      expect(page.broken).toEqual([])
    } finally {
      await tab.close()
    }
  })
})
