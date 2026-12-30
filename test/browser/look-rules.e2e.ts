import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { LANGS, PAGES, pathOf } from "../../lib/site/i18n"
import { Chrome } from "./chrome"

// The look rules of 2026-12-26, measured on the rendered pages against SITE_URL (a `next start` of the production
// build), at the five widths of the rule on connecting lines and in both themes:
// - a heading and its lead stand above their list or block, on the same left edge as its first item;
// - a chip under a text stands at least --text-chip-gap below the letters of the text's last line (one was
//   seen about 4 px from its text), and as far as the others of its kind on the page;
// - the row lines of the comparison table run through the Zoyya column at the same height as in the others;
// - a link of a picture ends at its parts, and a label's leader ends at its label;
// - a chip above a heading stands at least --space-3 from it; a tag of a list row sits inside the row;
// - a terminal or code block in a card keeps the card's padding; a text field shows one focus ring;
// - the header has one filled Download button and GitHub as an icon; nothing moves as a ticker;
// - a card standing alone in its group is drawn as a box of a card's width, not across the page.

const SITE = process.env.SITE_URL
if (!SITE) throw new Error("SITE_URL is not set: start the built site (next start) and point SITE_URL at it")

const WIDTHS = [320, 390, 761, 1080, 1440]
const THEMES = ["light", "dark"] as const

let chrome: Chrome
beforeAll(async () => {
  chrome = await Chrome.start()
})
afterAll(async () => {
  await chrome?.stop()
})

/** Runs `check` (an expression giving a list of faults) on each path at each width and theme. */
async function everywhere(paths: string[], check: string, widths = WIDTHS, least = 1, motion = false) {
  let seen = 0
  for (const path of paths)
    for (const theme of THEMES)
      for (const width of widths) {
        const tab = await chrome.open(SITE + path, { width, theme, motion })
        try {
          const r = await tab.ev<{ n: number; bad: string[] }>(check)
          seen += r.n
          expect(r.bad, `${path} ${width}px ${theme}: ${r.bad.join("; ")}`).toEqual([])
        } finally {
          await tab.close()
        }
      }
  expect(seen).toBeGreaterThanOrEqual(least)
}

const both = (page: (typeof PAGES)[number], hash = "") => LANGS.map((l) => pathOf(l, page, hash))

/** The sections whose heading stands above their list: [page, section, copy, list or block]. */
const STACKED: [(typeof PAGES)[number], string, string, string][] = [
  ["download", "needs", ".need-copy", ".need-list"],
  ["security", "limits", ".limits-copy", ".limits-list"],
  ["pricing", "license", ".lic-copy", ".lic-list"],
]

describe("a heading above its list", () => {
  for (const [page, id, copy, list] of STACKED)
    it(`${page} #${id}: heading, lead and first item on one left edge, the list below the lead`, async () => {
      const check = `(() => {
        const s = document.getElementById('${id}'), bad = [];
        const h = s.querySelector('${copy} .t-h2'), lead = s.querySelector('${copy} .t-lead'), list = s.querySelector('${list}');
        const first = list && [...list.querySelectorAll('*')].find((e) => e.getClientRects().length && e.getBoundingClientRect().width > 0) ;
        if (!h || !lead || !list) return { n: 0, bad: ['a part is missing'] };
        const L = (e) => e.getBoundingClientRect().left;
        const edge = L(h);
        const btn = s.querySelector('.lic-actions .actions > *');
        for (const [name, e] of [['lead', lead], ['list', list], ['first item', first], ...(btn ? [['button', btn]] : [])]) if (Math.abs(L(e) - edge) > 1) bad.push(name + ' starts ' + (L(e) - edge).toFixed(1) + ' px from the heading');
        if (list.getBoundingClientRect().top < lead.getBoundingClientRect().bottom) bad.push('the list is not below the lead');
        if (btn && btn.getBoundingClientRect().top < list.getBoundingClientRect().bottom) bad.push('the button is not below the list');
        return { n: 1, bad };
      })()`
      await everywhere(both(page), check, WIDTHS, LANGS.length * THEMES.length * WIDTHS.length)
    })
})

describe("a chip under a text", () => {
  // the pages with a text and a chip under it
  const paths = [...both("home"), ...both("pricing"), ...both("compare"), ...both("security")]
  it("stands at least --text-chip-gap below the letters of the text's last line, equal to its kind on the page", async () => {
    const check = `(() => {
      const bad = []; let n = 0; const kinds = {};
      const gap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--text-chip-gap') || getComputedStyle(document.documentElement).getPropertyValue('--space-4'));
      for (const row of document.querySelectorAll('.badges')) {
        const text = row.previousElementSibling;
        if (!text || !row.getClientRects().length || !text.matches('p, .t-lead, .cell-text')) continue;
        const r = document.createRange(); r.selectNodeContents(text);
        const lines = [...r.getClientRects()].filter((b) => b.width > 0 && b.height > 0);
        const last = Math.max(...lines.map((b) => b.bottom));
        const g = row.querySelector('.ef-badge').getBoundingClientRect().top - last;
        n++;
        // a minimum: a wider gap set on purpose stays
        if (g < gap - 1) bad.push('"' + row.textContent.trim().slice(0, 40) + '" stands ' + g.toFixed(1) + ' px under its text, under ' + gap);
        const kind = row.parentElement.className + ' / ' + text.className;
        (kinds[kind] ||= []).push(g);
      }
      // a chip that wraps under the words of its row (a mode of the home page at 760 px and below)
      for (const chip of document.querySelectorAll('.mode > .ef-badge')) {
        const text = chip.previousElementSibling;
        if (!text || !chip.getClientRects().length) continue;
        const r = document.createRange(); r.selectNodeContents(text);
        const lines = [...r.getClientRects()].filter((b) => b.width > 0 && b.height > 0);
        const last = Math.max(...lines.map((b) => b.bottom));
        const g = chip.getBoundingClientRect().top - last;
        if (g < 0) continue; // beside its words, not under them
        n++;
        if (g < gap - 1) bad.push('"' + chip.textContent.trim().slice(0, 40) + '" stands ' + g.toFixed(1) + ' px under its text, under ' + gap);
        (kinds['mode / ' + text.className] ||= []).push(g);
      }
      for (const [k, gs] of Object.entries(kinds)) if (Math.max(...gs) - Math.min(...gs) > 1) bad.push(k + ': gaps of one kind differ: ' + gs.map((g) => g.toFixed(1)).join(', '));
      return { n, bad };
    })()`
    // pricing 1, compare 5: 6 per language and page set, in each view (the home sections and the command pages
    // carry their mark in the heading, test/pages.test.ts and test/docs.test.ts); and the 4 modes of the home page,
    // whose chips go under their words at 320 and 390 px
    await everywhere(paths, check, WIDTHS, (6 * WIDTHS.length + 4 * 2) * LANGS.length * THEMES.length)
  })
})

describe("the comparison table", () => {
  it("draws each row line through the Zoyya column, at the height of the others, in a colour that reads on its tint", async () => {
    const check = `(() => {
      const bad = []; let n = 0;
      const rgb = (c) => (c.match(/[\\d.]+/g) || []).slice(0, 3).map(Number);
      const lum = (c) => { const v = rgb(c).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] };
      const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) };
      const plain = getComputedStyle(document.querySelector('.cmp tbody td:not(.z)'));
      const floor = ratio(plain.borderBottomColor, getComputedStyle(document.querySelector('.table-scroll')).backgroundColor) - 0.05;
      for (const tr of document.querySelectorAll('.cmp tr')) {
        const cells = [...tr.children], z = cells.find((c) => c.classList.contains('z'));
        if (!z) { bad.push('a row with no Zoyya cell'); continue; }
        n++;
        const line = (c) => { const st = getComputedStyle(c); return { w: parseFloat(st.borderBottomWidth), y: c.getBoundingClientRect().bottom - parseFloat(st.borderBottomWidth) } };
        const zl = line(z), zs = getComputedStyle(z);
        const name = cells[0].textContent.trim();
        if (zl.w < 1) bad.push(name + ': no line in the Zoyya column');
        for (const c of cells) { const l = line(c); if (Math.abs(l.y - zl.y) > 1 || l.w !== zl.w) bad.push(name + ': a line at ' + l.y.toFixed(1) + ' (' + l.w + ' px), the Zoyya line at ' + zl.y.toFixed(1) + ' (' + zl.w + ' px)') }
        const r = ratio(zs.borderBottomColor, zs.backgroundColor);
        if (r < floor) bad.push(name + ': the Zoyya line reads ' + r.toFixed(2) + ' on its tint, the others ' + (floor + 0.05).toFixed(2));
      }
      if (/^zoyya$/.test(document.querySelector('.cmp thead .z').textContent.trim())) bad.push('the column says zoyya, not Zoyya');
      return { n, bad };
    })()`
    // At 760 px and below the table is one block per fact (newcomer-walk.e2e.ts reads it there), so it has no
    // row line across columns to check.
    await everywhere(both("compare"), check, [820, 1440], 9 * LANGS.length * THEMES.length * 2)
  })
})

describe("a picture", () => {
  it("ends each link at its parts and each leader at its label", async () => {
    const check = `(async () => {
      const bad = []; let n = 0;
      for (const svg of document.querySelectorAll('svg[data-art]')) {
        if (!svg.getClientRects().length) continue;
        svg.scrollIntoView({ block: 'center' });
        await new Promise((r) => setTimeout(r, 50));
        const m = svg.getScreenCTM();
        const at = (q) => { const p = new DOMPoint(q.x, q.y).matrixTransform(m); return [p.x, p.y] };
        const off = (p, b) => Math.max(b.left - p[0], p[0] - b.right, b.top - p[1], p[1] - b.bottom, 0);
        for (const l of svg.querySelectorAll('path.flow-line')) {
          const [a, b] = l.dataset.link.split(' ');
          const len = l.getTotalLength();
          for (const [name, p] of [[a, at(l.getPointAtLength(0))], [b, at(l.getPointAtLength(len))]]) {
            const part = svg.querySelector('[data-part="' + name + '"]');
            n++;
            if (!part) { bad.push(svg.dataset.art + ' ' + l.dataset.link + ': no part ' + name); continue; }
            const d = off(p, part.getBoundingClientRect());
            if (d > 1) bad.push(svg.dataset.art + ' ' + l.dataset.link + ': ends ' + d.toFixed(1) + ' px off ' + name);
          }
        }
        const holder = svg.closest('.art');
        for (const l of svg.querySelectorAll('[data-leader]')) {
          if (getComputedStyle(l).display === 'none') continue;
          const c = holder && holder.querySelector('.chip[data-chip="' + l.dataset.leader + '"]');
          if (!c || getComputedStyle(c).display === 'none' || getComputedStyle(c).position === 'static') continue;
          n++;
          const tip = at(l.getPointAtLength(l.getTotalLength()));
          const d = off(tip, c.getBoundingClientRect());
          if (d > 1) bad.push(svg.dataset.art + ' ' + l.dataset.leader + ': its leader ends ' + d.toFixed(1) + ' px from its label');
        }
      }
      return { n, bad };
    })()`
    await everywhere(
      PAGES.flatMap((p) => both(p)),
      check,
      WIDTHS,
      100,
    )
  })
})

const ALL = PAGES.flatMap((p) => both(p)).concat(LANGS.map((l) => `${l === "en" ? "" : "/id"}/docs/commands/doctor`))

describe("a chip above a heading", () => {
  it("stands at least --space-3 above it", async () => {
    const check = `(() => {
      const bad = []; let n = 0;
      const min = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--space-3')) || 12;
      for (const h of document.querySelectorAll('h1, h2, h3')) {
        const prev = h.previousElementSibling;
        if (!prev) continue;
        for (const c of prev.matches('.ef-badge') ? [prev] : prev.querySelectorAll('.ef-badge')) {
          if (!c.getClientRects().length) continue;
          n++;
          // a minimum: a wider gap set on purpose stays
          const g = h.getBoundingClientRect().top - c.getBoundingClientRect().bottom;
          if (g < min - 1) bad.push('"' + h.textContent.trim().slice(0, 40) + '": its chip stands ' + g.toFixed(1) + ' px above it, under ' + min);
        }
      }
      return { n, bad };
    })()`
    // the three app cards of the download page, in each language, theme and width
    await everywhere(ALL, check, [390, 1440], 3 * LANGS.length * THEMES.length * 2)
  })
})

describe("a tag of a list row", () => {
  it("sits inside the row's hover ground", async () => {
    const check = `(() => {
      const bad = []; let n = 0;
      for (const b of document.querySelectorAll('li .ef-badge, a .ef-badge, tr .ef-badge')) {
        if (!b.getClientRects().length) continue;
        const row = b.closest('li, a, tr').getBoundingClientRect(), t = b.getBoundingClientRect();
        n++;
        if (t.left < row.left - 0.5 || t.right > row.right + 0.5 || t.top < row.top - 0.5 || t.bottom > row.bottom + 0.5) bad.push('"' + b.textContent.trim() + '" crosses its row');
      }
      return { n, bad };
    })()`
    await everywhere(ALL, check, [390, 1440], 1)
  })
})

describe("a terminal in a card", () => {
  it("keeps the card's padding on all four sides", async () => {
    const check = `(() => {
      const bad = []; let n = 0;
      for (const blk of document.querySelectorAll('.card .win, .card pre')) {
        if (!blk.getClientRects().length || blk.parentElement.closest('.win, pre')) continue;
        const card = blk.closest('.card'), st = getComputedStyle(card), c = card.getBoundingClientRect(), b = blk.getBoundingClientRect();
        const side = { left: b.left - c.left - parseFloat(st.borderLeftWidth) - parseFloat(st.paddingLeft), right: c.right - b.right - parseFloat(st.borderRightWidth) - parseFloat(st.paddingRight), top: b.top - c.top - parseFloat(st.borderTopWidth) - parseFloat(st.paddingTop), bottom: c.bottom - b.bottom - parseFloat(st.borderBottomWidth) - parseFloat(st.paddingBottom) };
        n++;
        for (const [k, v] of Object.entries(side)) if (v < -1) bad.push(card.className + ': its terminal is ' + (-v).toFixed(1) + ' px into the ' + k + ' padding');
      }
      return { n, bad };
    })()`
    await everywhere(ALL, check, [390, 1440], 4)
  })
})

describe("a text field", () => {
  // the docs search is the site's one text field (no textarea or select). Focused, a row of pixels at its mid height
  // across its left edge holds exactly one run of colour that is neither the page nor the field's ground.
  for (const lang of LANGS)
    for (const theme of THEMES)
      it(`${lang} ${theme}: shows one focus line, on the outer field, at 3:1 against the page`, async () => {
        const tab = await chrome.open(SITE + pathOf(lang, "docs"), { width: 1440, theme })
        try {
          const at = await tab.ev<{ x: number; y: number; page: number[]; ground: number[]; ratio: number }>(`(async () => {
            const i = document.querySelector('.docs-search-input');
            i.scrollIntoView({ block: 'center' });
            i.focus({ focusVisible: true });
            await new Promise((r) => setTimeout(r, 100));
            const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
            const rgb = (css) => { c.clearRect(0, 0, 1, 1); c.fillStyle = css; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3) };
            let g = i.parentElement; while (getComputedStyle(g).backgroundColor === 'rgba(0, 0, 0, 0)') g = g.parentElement;
            const lum = (v) => { const l = v.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] };
            const page = rgb(getComputedStyle(g).backgroundColor), ring = rgb(getComputedStyle(i).outlineColor);
            const ratio = (Math.max(lum(page), lum(ring)) + 0.05) / (Math.min(lum(page), lum(ring)) + 0.05);
            const r = i.getBoundingClientRect();
            return { x: r.left, y: r.top + r.height / 2, page, ground: rgb(getComputedStyle(i).backgroundColor), ratio };
          })()`)
          expect(at.ratio, "the ring against the page").toBeGreaterThanOrEqual(3)
          const { data } = await tab.send<{ data: string }>("Page.captureScreenshot", { format: "png" })
          const row = await tab.ev<number[][]>(`(async () => {
            const img = await createImageBitmap(new Blob([Uint8Array.from(atob('${data}'), (c) => c.charCodeAt(0))], { type: 'image/png' }));
            const c = new OffscreenCanvas(img.width, img.height).getContext('2d'); c.drawImage(img, 0, 0);
            const out = []; for (let x = Math.round(${at.x}) - 10; x <= Math.round(${at.x}) + 10; x++) out.push([...c.getImageData(x, Math.round(${at.y}), 1, 1).data].slice(0, 3));
            return out;
          })()`)
          const near = (a: number[], b: number[]) => a.every((v, k) => Math.abs(v - b[k]) <= 12)
          const other = row.map((p) => !near(p, at.page) && !near(p, at.ground))
          const runs = other.filter((o, k) => o && !other[k - 1]).length
          expect(runs, `pixels ${JSON.stringify(row)}, page ${at.page}, ground ${at.ground}`).toBe(1)
        } finally {
          await tab.close()
        }
      })
})

describe("the header download control", () => {
  it("is one filled button named Download or Unduh, GitHub as an icon alone", async () => {
    const check = `(() => {
      const bad = [];
      const id = document.documentElement.lang.startsWith('id');
      const name = id ? 'Unduh' : 'Download';
      const head = document.querySelector('header');
      const dl = [...head.querySelectorAll('a[href$="/download"]')].filter((a) => !a.closest('nav'));
      for (const a of dl) {
        if (a.textContent.trim() !== name) bad.push('a download control says "' + a.textContent.trim() + '"');
        if (!a.matches('.ef-btn--primary')) bad.push('a download control is not the filled button');
      }
      const shown = dl.filter((a) => a.getClientRects().length && a.closest('.ef-site-header__inner'));
      for (const a of shown) { const bg = getComputedStyle(a).backgroundColor; if (/rgba\\(.*, 0\\)$|transparent/.test(bg)) bad.push('the download button has no fill'); }
      const gh = head.querySelector('.ef-site-header__inner a[href*="github.com"]');
      // its name is text for a screen reader and its tooltip; what shows is the icon in a square box
      const gb = gh && gh.getClientRects().length ? gh.getBoundingClientRect() : null;
      if (gb && (Math.abs(gb.width - gb.height) > 1 || !gh.querySelector('svg'))) bad.push('GitHub in the header is not an icon alone: ' + gb.width + ' x ' + gb.height);
      return { n: dl.length, bad };
    })()`
    await everywhere(LANGS.map((l) => pathOf(l, "home")), check, [390, 1440], 8)
  })
})

describe("a moving strip of words", () => {
  it("is not on any page", async () => {
    const check = `(() => {
      const bad = [];
      if (document.querySelector('marquee, [class*=ticker], [class*=marquee]')) bad.push('a ticker is on the page');
      for (const e of document.querySelectorAll('*')) { const st = getComputedStyle(e); if (st.animationName !== 'none' && st.animationIterationCount === 'infinite' && e.textContent.trim().length > 20) bad.push(e.className + ' moves without end'); }
      return { n: 1, bad };
    })()`
    await everywhere(ALL, check, [390, 1440], 1, true)
  })
})

describe("a card alone in its group", () => {
  it("is drawn as a box, no wider than half the page, unless it holds a stacked list", async () => {
    const check = `(() => {
      const bad = []; let n = 0;
      const wrap = document.querySelector('main .wrap').getBoundingClientRect().width;
      for (const c of document.querySelectorAll('.card')) {
        if (!c.getClientRects().length) continue;
        const st = getComputedStyle(c);
        n++;
        if (parseFloat(st.borderTopWidth) < 1 || parseFloat(st.borderTopLeftRadius) <= 0) bad.push(c.className + ' is not drawn as a box');
        const kin = [...c.parentElement.children].filter((k) => k.classList.contains('card') && k.getClientRects().length);
        if (kin.length === 1 && !c.closest('.need-list, .limits-list, .lic-list, .docs-side') && c.getBoundingClientRect().width > wrap / 2 + 24) bad.push(c.className + ' stands alone ' + c.getBoundingClientRect().width.toFixed(0) + ' px wide');
      }
      return { n, bad };
    })()`
    await everywhere(ALL, check, [1440], 10)
  })
})

describe("the Zoyya column's row line in pixels", () => {
  // The line inside the column is olive: its hue within 20 degrees of --accent's (olive, about 67, so 47 to 87; the
  // Meridian default was copper peach, hue about 31), and it reads at least as well on the tint as the plain line
  // on a plain cell. Sampled from a screenshot, light and dark.
  for (const theme of THEMES)
    it(`${theme}: olive, at least the plain line's contrast`, async () => {
      const tab = await chrome.open(SITE + pathOf("en", "compare"), { width: 1440, theme })
      try {
        const at = await tab.ev<{ zx: number; px: number; y: number; zg: number[]; pg: number[]; accent: number[] }>(`(() => {
          const row = document.querySelectorAll('.cmp tbody tr')[1]; row.scrollIntoView({ block: 'center' });
          const z = row.querySelector('.z'), p = row.children[2];
          const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
          const rgb = (css) => { c.clearRect(0, 0, 1, 1); c.fillStyle = css; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3) };
          const zr = z.getBoundingClientRect(), pr = p.getBoundingClientRect();
          return { zx: zr.left + zr.width / 2, px: pr.left + pr.width / 2, y: zr.bottom - 0.5, zg: rgb(getComputedStyle(z).backgroundColor), pg: rgb(getComputedStyle(document.querySelector('.table-scroll')).backgroundColor), accent: rgb(getComputedStyle(document.documentElement).getPropertyValue('--accent')) };
        })()`)
        const { data } = await tab.send<{ data: string }>("Page.captureScreenshot", { format: "png" })
        const [zl, pl] = await tab.ev<number[][]>(`(async () => {
          const img = await createImageBitmap(new Blob([Uint8Array.from(atob('${data}'), (c) => c.charCodeAt(0))], { type: 'image/png' }));
          const c = new OffscreenCanvas(img.width, img.height).getContext('2d'); c.drawImage(img, 0, 0);
          return [${at.zx}, ${at.px}].map((x) => [...c.getImageData(Math.round(x), Math.floor(${at.y}), 1, 1).data].slice(0, 3));
        })()`)
        const hue = ([r, g, b]: number[]) => {
          const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn
          if (!d) return NaN
          const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4
          return (h * 60 + 360) % 360
        }
        const lum = (v: number[]) => { const l = v.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2] }
        const ratio = (a: number[], b: number[]) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
        const a = hue(at.accent), h = hue(zl)
        expect(Math.abs(h - a), `line ${zl} hue ${h.toFixed(0)}, accent hue ${a.toFixed(0)}`).toBeLessThanOrEqual(20)
        expect(ratio(zl, at.zg), `inside ${zl} on ${at.zg}, outside ${pl} on ${at.pg}`).toBeGreaterThanOrEqual(ratio(pl, at.pg) - 0.02)
      } finally {
        await tab.close()
      }
    })
})

describe("the Indonesian header from 860 to 1000 px", () => {
  // the longest words (Perbandingan, Dokumentasi, Unduh) where the full header first shows
  for (const width of [860, 900, 940, 1000])
    for (const theme of THEMES)
      it(`${width} ${theme}: one row, nothing overlaps or wraps, every tool 44 px`, async () => {
        const tab = await chrome.open(SITE + pathOf("id", "home"), { width, theme })
        try {
          const bad = await tab.ev<string[]>(`(() => {
            const bad = [];
            const bar = document.querySelector('.ef-site-header__inner').getBoundingClientRect();
            const tools = '.ef-site-header__inner > .ef-header-tools > *';
            const parts = [document.querySelector('.ef-site-header__brand'), ...document.querySelectorAll('.ef-site-header__nav a'), ...document.querySelectorAll(tools)];
            if (parts.length !== 9 || parts.some((e) => !e.getClientRects().length)) bad.push(parts.filter((e) => e.getClientRects().length).length + ' of 9 parts shown');
            const r = parts.map((e) => e.getBoundingClientRect());
            for (let i = 1; i < r.length; i++) if (r[i].left < r[i - 1].right - 0.5) bad.push(parts[i].textContent.trim() + ' overlaps ' + parts[i - 1].textContent.trim());
            for (const [i, e] of parts.entries()) { if (e.matches('.ef-site-header__nav a') && r[i].height > 46) bad.push(e.textContent.trim() + ' wraps'); if (r[i].top < bar.top - 0.5 || r[i].bottom > bar.bottom + 0.5) bad.push(e.textContent.trim() + ' leaves the bar'); }
            for (const e of document.querySelectorAll(tools)) if (Math.abs(e.getBoundingClientRect().height - 44) > 1) bad.push('a tool is ' + e.getBoundingClientRect().height + ' px high');
            if (r[r.length - 1].right > bar.right + 0.5) bad.push('Unduh ends ' + (r[r.length - 1].right - bar.right).toFixed(1) + ' px past the bar');
            if (document.documentElement.scrollWidth > innerWidth) bad.push('the page scrolls sideways');
            return bad;
          })()`)
          expect(bad).toEqual([])
        } finally {
          await tab.close()
        }
      })
})

describe("no sideways scroll (details page, 2026-12-26)", () => {
  for (const lang of LANGS)
    for (const width of [320, 390, 430])
      it(`${lang} ${width}: the page does not scroll sideways, menu closed and open`, async () => {
        const tab = await chrome.open(SITE + pathOf(lang, "home"), { width, theme: "light" })
        try {
          const closed = await tab.ev<number[]>("[document.documentElement.scrollWidth, document.documentElement.clientWidth]")
          expect(closed[0], `${lang} ${width} closed: scrollWidth ${closed[0]}, clientWidth ${closed[1]}`).toBe(closed[1])
          await tab.ev("(document.querySelector('.ef-site-header__menu')?.click(), true)")
          const open = await tab.ev<number[]>("new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done([document.documentElement.scrollWidth, document.documentElement.clientWidth, document.querySelector('.ef-site-header__menu')?.getAttribute('aria-expanded') === 'true' ? 1 : 0]))))")
          expect(open[2], `${lang} ${width}: the menu did not open`).toBe(1)
          expect(open[0], `${lang} ${width} open: scrollWidth ${open[0]}, clientWidth ${open[1]}`).toBe(open[1])
        } finally {
          await tab.close()
        }
      })
})
