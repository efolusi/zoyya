import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { LANGS, pathOf } from "../../lib/site/i18n"
import { Chrome } from "./chrome"

// The language a reader opened is remembered on the reader's side: the page's own script writes the cookie `lang`
// when it loads (components/shared/remember-language.tsx), and no page answer carries Set-Cookie. The picker at
// `/` reads that cookie (test/lang-route.test.ts); `next start` has no Worker in front, so the picker is not here.

const SITE = process.env.SITE_URL
if (!SITE) throw new Error("SITE_URL is not set: start the built site (next start) and point SITE_URL at it")

let chrome: Chrome
beforeAll(async () => {
  chrome = await Chrome.start()
})
afterAll(async () => {
  await chrome?.stop()
})

describe("the language a reader opened", () => {
  it.each(LANGS)("is stored by the page's script when the page loads, with no cookie before (%s)", async (lang) => {
    for (const page of ["home", "pricing"] as const) {
      const tab = await chrome.open(SITE + pathOf(lang, page), { width: 1440, theme: "light" })
      try {
        const cookie = await tab.ev<string>(
          `new Promise((resolve) => { const t0 = Date.now(); const look = () => (/(^|; )lang=/.test(document.cookie) || Date.now() - t0 > 5000 ? resolve(document.cookie) : setTimeout(look, 50)); look() })`,
        )
        expect(cookie, `${lang} ${page}`).toMatch(new RegExp(`(^|; )lang=${lang}($|;)`))
      } finally {
        await tab.close()
      }
    }
  })

  it("is never sent by a page answer", async () => {
    for (const lang of LANGS) {
      for (const cookie of ["", "lang=en", "lang=id"]) {
        const response = await fetch(SITE + pathOf(lang, "home"), { headers: cookie ? { cookie } : {} })
        expect(response.status).toBe(200)
        expect(response.headers.get("set-cookie"), `${lang} ${cookie}`).toBeNull()
      }
    }
  })
})
