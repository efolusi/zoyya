import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { GET as cardEn } from "../app/og/en.png/route"
import { GET as cardId } from "../app/og/id.png/route"
import { LANGS, PAGES } from "../lib/site/i18n"
import { CARD as TAGLINE, pageMetadata, siteMetadata } from "../lib/site/meta"
import { OgCard, ogCardResponse } from "../lib/site/og-card"

// The address of each card is written out here on purpose: a crawler reads it from
// the page, so a rename must be a decision and not a side effect.
const CARD = { en: "/og/en.png", id: "/og/id.png" } as const

const bytes = async (res: Response) => Buffer.from(await res.arrayBuffer())

describe("the social card of a page", () => {
  it.each(LANGS)("is set for Open Graph and for Twitter on every page (%s)", (lang) => {
    for (const page of PAGES) {
      const meta = pageMetadata(lang, page)
      const open = [meta.openGraph?.images].flat()
      const twitter = [meta.twitter?.images].flat()
      expect(open).toHaveLength(1)
      expect(twitter).toHaveLength(1)
      expect(open[0]).toMatchObject({ url: CARD[lang], width: 1200, height: 630, alt: TAGLINE[lang] })
      expect(String((twitter[0] as { url?: string })?.url ?? twitter[0])).toBe(CARD[lang])
    }
  })

  it("is the English card on the pages that have no language of their own", () => {
    const meta = siteMetadata("en")
    expect([meta.openGraph?.images].flat()[0]).toMatchObject({ url: CARD.en })
    expect(String([meta.twitter?.images].flat()[0])).toContain(CARD.en)
  })

  it.each(LANGS)("says the tagline of its own language, under the name (%s)", (lang) => {
    const markup = renderToStaticMarkup(createElement(OgCard, { lang }))
    expect(markup).toContain(TAGLINE[lang])
    expect(markup).toContain(">Zoyya<")
  })

  it("is not the same text in both languages", () => {
    expect(TAGLINE.id).not.toBe(TAGLINE.en)
  })

  it.each([
    ["en", cardEn],
    ["id", cardId],
  ] as const)("is served as a PNG of 1200 x 630 at its address (%s)", async (_lang, get) => {
    const res = await get()
    expect(res.status).toBe(200)
    expect(res.headers.get("content-type")).toBe("image/png")
    const png = await bytes(res)
    expect(png.byteLength).toBeGreaterThan(1000)
    expect(png.subarray(1, 4).toString()).toBe("PNG")
    expect(png.readUInt32BE(16)).toBe(1200)
    expect(png.readUInt32BE(20)).toBe(630)
  })

  it("is the card of its own language at each address, and the two cards differ", async () => {
    // Swapping the language a route calls would serve the English card to the Indonesian page.
    const [en, id] = await Promise.all([bytes(await cardEn()), bytes(await cardId())])
    expect(en.equals(id)).toBe(false)
    expect(en.equals(await bytes(ogCardResponse("en")))).toBe(true)
    expect(id.equals(await bytes(ogCardResponse("id")))).toBe(true)
  })
})
