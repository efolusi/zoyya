import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { LANGS, pathOf } from "../../lib/site/i18n"
import { Chrome } from "./chrome"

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
