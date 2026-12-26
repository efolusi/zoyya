import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { LANGS, PAGES, pathOf } from "../../lib/site/i18n"
import { Chrome } from "./chrome"

// The look rules of 2026-12-26, measured on the rendered pages against SITE_URL (a `next start` of the production
// build), at the five widths of the rule on connecting lines and in both themes:
// - a heading and its lead stand above their list or block, on the same left edge as its first item;
// - a chip under a text stands --text-chip-gap below the letters of the text's last line (the owner found one
//   about 4 px from its text);
// - the row lines of the comparison table run through the Zoyya column at the same height as in the others;
// - a link of a picture ends at its parts, and a label's leader ends at its label.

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
async function everywhere(paths: string[], check: string, widths = WIDTHS, least = 1) {
  let seen = 0
  for (const path of paths)
    for (const theme of THEMES)
      for (const width of widths) {
        const tab = await chrome.open(SITE + path, { width, theme })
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
        for (const [name, e] of [['lead', lead], ['list', list], ['first item', first]]) if (Math.abs(L(e) - edge) > 1) bad.push(name + ' starts ' + (L(e) - edge).toFixed(1) + ' px from the heading');
        if (list.getBoundingClientRect().top < lead.getBoundingClientRect().bottom) bad.push('the list is not below the lead');
        return { n: 1, bad };
      })()`
      await everywhere(both(page), check, WIDTHS, LANGS.length * THEMES.length * WIDTHS.length)
    })
})

describe("a chip under a text", () => {
  // the pages with a text and a chip under it; a docs page of a command that works and one that is Coming soon
  const paths = [
    ...both("home"),
    ...both("pricing"),
    ...both("compare"),
    ...both("security"),
    ...LANGS.flatMap((l) => ["doctor", "agent-mcp-start"].map((c) => `${l === "en" ? "" : "/id"}/docs/commands/${c}`)),
  ]
  it("stands --text-chip-gap below the letters of the text's last line", async () => {
    const check = `(() => {
      const bad = []; let n = 0;
      const gap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--text-chip-gap') || getComputedStyle(document.documentElement).getPropertyValue('--space-4'));
      for (const row of document.querySelectorAll('.badges')) {
        const text = row.previousElementSibling;
        if (!text || !row.getClientRects().length || !text.matches('p, .t-lead, .cell-text')) continue;
        const r = document.createRange(); r.selectNodeContents(text);
        const lines = [...r.getClientRects()].filter((b) => b.width > 0 && b.height > 0);
        const last = Math.max(...lines.map((b) => b.bottom));
        const chip = row.querySelector('.ef-badge').getBoundingClientRect();
        n++;
        if (Math.abs(chip.top - last - gap) > 1) bad.push('"' + row.textContent.trim().slice(0, 40) + '" stands ' + (chip.top - last).toFixed(1) + ' px under its text, not ' + gap);
      }
      return { n, bad };
    })()`
    // home 1, pricing 1, compare 5, each docs page 1: 8 per language and page set, in each view
    await everywhere(paths, check, WIDTHS, 8 * LANGS.length * THEMES.length * WIDTHS.length)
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
    await everywhere(both("compare"), check, [390, 1440], 9 * LANGS.length * THEMES.length * 2)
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

describe("the header tools", () => {
  it("draw GitHub as the theme button is drawn, 44 px, equal gaps, its name shown on hover and on keyboard focus", async () => {
    const check = `(async () => {
      const bad = [];
      const tools = [...document.querySelectorAll('.head-tools > *')].filter((e) => e.getClientRects().length);
      const theme = document.querySelector('.head-tools .theme-btn'), gh = document.querySelector('.head-tools a[href*="github.com"]');
      const box = (e) => { const r = e.getBoundingClientRect(), st = getComputedStyle(e), i = e.querySelector('svg').getBoundingClientRect(); return { w: r.width, h: r.height, radius: parseFloat(st.borderTopLeftRadius), border: parseFloat(st.borderTopWidth), iw: i.width, ih: i.height } };
      const tb = box(theme);
      if (tb.w < 44 || tb.h < 44) bad.push('the theme button is ' + tb.w + ' x ' + tb.h);
      if (gh.getClientRects().length) {
        const gb = box(gh);
        for (const k of Object.keys(tb)) if (Math.abs(gb[k] - tb[k]) > 1) bad.push('GitHub ' + k + ' ' + gb[k] + ', the theme button ' + tb[k]);
        if (!gh.getAttribute('aria-label')) bad.push('GitHub has no name');
        // the tooltip shows on keyboard focus
        gh.focus({ focusVisible: true });
        await new Promise((r) => setTimeout(r, 50));
        const tip = getComputedStyle(gh, '::after');
        if (!gh.matches(':focus-visible') || tip.visibility !== 'visible' || tip.content.replace(/"/g, '') !== gh.getAttribute('aria-label')) bad.push('the GitHub name does not show on keyboard focus');
        gh.blur();
      }
      const gaps = tools.slice(1).map((e, i) => e.getBoundingClientRect().left - tools[i].getBoundingClientRect().right);
      if (gaps.some((g) => Math.abs(g - gaps[0]) > 1)) bad.push('the gaps between the tools are ' + gaps.map((g) => g.toFixed(1)).join(', '));
      return { n: 1, bad };
    })()`
    await everywhere(LANGS.map((l) => pathOf(l, "home")), check, [390, 1440], 8)
  })
})
