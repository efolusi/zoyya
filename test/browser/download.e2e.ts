import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { LANGS, PAGES, otherLang, pathOf, switchPath } from "../../lib/site/i18n"
import { Chrome, type Tab } from "./chrome"

// The download page in a browser: the terminals, the cards around them, the Linux tabs; and the language link
// of the header on every page.
//
// Seen 2026-12-24 at 1440 dark: the Linux terminal was one block of 20 wrapped lines, the "From source" terminal
// stood two thirds empty, and the third card was empty under its two rows. The two cards of the
// second row stand as tall as each other, so only the taller of the two holds no empty space under its content.

const SITE = process.env.SITE_URL
if (!SITE) throw new Error("SITE_URL is not set: start the built site (next start) and point SITE_URL at it")

let chrome: Chrome
beforeAll(async () => {
  chrome = await Chrome.start()
})
afterAll(async () => {
  await chrome?.stop()
})

async function at<T>(url: string, width: number, f: (tab: Tab) => Promise<T>): Promise<T> {
  const tab = await chrome.open(url, { width, theme: "dark" })
  try {
    return await f(tab)
  } finally {
    await tab.close()
  }
}

describe("the terminals of the download page at 1440", () => {
  it("show each line on one row, with nothing cut off", async () => {
    for (const lang of LANGS)
      await at(SITE + pathOf(lang, "download"), 1440, async (tab) => {
        const rows = await tab.ev<{ id: string; lines: number; rows: number; over: number }[]>(`[...document.querySelectorAll('#build .win pre')].map((pre) => {
          const cs = getComputedStyle(pre);
          const lh = parseFloat(cs.lineHeight);
          const inner = pre.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
          return { id: pre.id, lines: pre.innerText.trimEnd().split('\\n').length, rows: Math.round(inner / lh), over: pre.scrollWidth - pre.clientWidth };
        })`)
        expect(rows.length).toBe(3)
        for (const r of rows) {
          expect(r.rows, `${lang} #${r.id}: rows on screen`).toBe(r.lines)
          expect(r.over, `${lang} #${r.id}: wider than its window`).toBeLessThanOrEqual(0)
        }
      })
  })
})

describe("the install cards", () => {
  for (const width of [1440, 820, 390])
    it(`hold no empty stretch at ${width}`, async () => {
      for (const lang of LANGS)
        await at(SITE + pathOf(lang, "download"), width, async (tab) => {
          const cards = await tab.ev<{ gap: number; win: number; top: number; height: number }[]>(`[...document.querySelectorAll('.way')].map((c) => {
            const pad = parseFloat(getComputedStyle(c).paddingBottom) + parseFloat(getComputedStyle(c).borderBottomWidth);
            const last = Math.max(...[...c.children].map((e) => e.getBoundingClientRect().bottom));
            const win = c.querySelector('.win');
            const slack = win ? win.getBoundingClientRect().height - [...win.children].reduce((h, e) => h + e.getBoundingClientRect().height, 0) : 0;
            const r = c.getBoundingClientRect();
            return { gap: Math.round(r.bottom - pad - last), win: Math.round(slack), top: Math.round(r.top), height: Math.round(r.height) };
          })`)
          expect(cards.length).toBe(3)
          // a long command scrolls inside its terminal; nothing in a card reaches past the card's edge
          const out = await tab.ev<string[]>(`[...document.querySelectorAll('#build .way, #build .verify')].flatMap((c) => {
            const edge = c.getBoundingClientRect().right;
            return [...c.querySelectorAll('*')].filter((e) => !e.closest('pre') && e.getBoundingClientRect().right > edge + 0.5).map((e) => e.className || e.tagName);
          })`)
          expect(out, `${lang} at ${width}: past the card's edge`).toEqual([])
          const [linux, a, b] = cards
          expect(linux.gap, `${lang} card 1: empty space under its content`).toBeLessThanOrEqual(1)
          if (a.top === b.top) {
            // side by side: as tall as each other, and the taller one is full
            expect(Math.abs(a.height - b.height), `${lang} at ${width}: second row heights`).toBeLessThanOrEqual(1)
            expect(Math.min(a.gap, b.gap), `${lang} at ${width}: second row, empty space under both`).toBeLessThanOrEqual(1)
          } else for (const [i, c] of [a, b].entries()) expect(c.gap, `${lang} card ${i + 2}: empty space under its content`).toBeLessThanOrEqual(1)
          for (const [i, c] of cards.entries()) expect(c.win, `${lang} card ${i + 1}: terminal taller than its text`).toBeLessThanOrEqual(1)
        })
    })
})

describe("the Linux tabs", () => {
  it("follow the tabs pattern and show the steps with the checks and service install in each", async () => {
    for (const lang of LANGS)
      await at(SITE + pathOf(lang, "download"), 1440, async (tab) => {
        const state = () =>
          tab.ev<{ sel: string; focus: string; lines: string[]; hash: string }>(`({
            sel: document.querySelector('[role=tab][aria-selected=true]').id,
            focus: document.activeElement.id,
            lines: document.getElementById('pkg-cmd').innerText.trimEnd().split('\\n'),
            hash: location.hash,
          })`)
        const key = async (k: string) => {
          await tab.send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code: k, windowsVirtualKeyCode: { ArrowRight: 39, ArrowLeft: 37, Home: 36, End: 35 }[k] })
          await tab.send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code: k })
          await new Promise((r) => setTimeout(r, 50))
        }
        expect(await tab.ev<number>("document.querySelectorAll('[role=tablist] [role=tab][tabindex=\"0\"]').length")).toBe(1)
        await tab.ev("document.getElementById('install-tab-deb').focus()")
        await key("ArrowRight")
        let s = await state()
        expect([s.sel, s.focus]).toEqual(["install-tab-rpm", "install-tab-rpm"])
        expect(s.lines[4]).toMatch(/sudo dnf install \.\/zoyya-[\d.]+-1\.x86_64\.rpm$/)
        await key("ArrowRight")
        s = await state()
        expect(s.sel).toBe("install-tab-archive")
        await key("ArrowRight")
        expect((await state()).sel).toBe("install-tab-deb")
        await key("ArrowLeft")
        expect((await state()).sel).toBe("install-tab-archive")
        await key("Home")
        expect((await state()).sel).toBe("install-tab-deb")
        await key("End")
        expect((await state()).sel).toBe("install-tab-archive")
        await tab.ev("document.querySelector('.install-arch button:last-child').click()")
        s = await state()
        expect(s.hash).toBe("#linux-archive-arm64")
        expect(s.lines[0]).toContain("zoyya_")
        expect(s.lines[0]).toContain("_linux_arm64.tar.gz")
        for (const k of ["deb", "rpm", "archive"]) {
          await tab.ev(`document.getElementById('install-tab-${k}').click()`)
          s = await state()
          expect(s.lines.length, k).toBe(6)
          expect(s.lines.every((l) => l.startsWith("$ ") || l.startsWith("    --signer-workflow ")), k).toBe(true)
          expect(s.lines[5], k).toMatch(/service install$/)
        }
      })
  })

  it("open on the choice in the address", async () => {
    await at(SITE + pathOf("en", "download") + "#linux-rpm-arm64", 1440, async (tab) => {
      await new Promise((r) => setTimeout(r, 100))
      expect(await tab.ev<string>("document.getElementById('pkg-cmd').innerText")).toContain("aarch64.rpm")
    })
  })
})

describe("the language link of the header", () => {
  it("leads to the same page in the other language, on every page", async () => {
    for (const lang of LANGS)
      for (const page of PAGES)
        await at(SITE + pathOf(lang, page), 1440, async (tab) => {
          const want = switchPath(otherLang(lang), pathOf(otherLang(lang), page))
          const href = await tab.ev<string>("document.querySelector('.ef-site-header__inner a[hreflang]').getAttribute('href')")
          expect(href, pathOf(lang, page)).toBe(want)
          const menu = await tab.ev<string[]>("[...document.querySelectorAll('.ef-site-header__panel a[hreflang]')].map((a) => a.getAttribute('href'))")
          expect(menu, `${pathOf(lang, page)}: menu`).toEqual([want])
        })
  })

  for (const width of [1440, 1024, 820])
    it(`touches nothing in the header at ${width}`, async () => {
      for (const lang of LANGS)
        await at(SITE + pathOf(lang, "home"), width, async (tab) => {
          const gaps = await tab.ev<number[]>(`(() => {
            const parts = [document.querySelector('.ef-site-header__brand'), document.querySelector('.ef-site-header__nav'), ...document.querySelectorAll('.ef-site-header__inner > .ef-header-tools > *')]
              .filter((e) => e && e.getBoundingClientRect().width > 0)
              .map((e) => e.getBoundingClientRect());
            return parts.slice(1).map((r, i) => Math.round(r.left - parts[i].right));
          })()`)
          for (const g of gaps) expect(g, `${lang} at ${width}: ${gaps}`).toBeGreaterThanOrEqual(8)
        })
    })
})
