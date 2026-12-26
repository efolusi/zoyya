import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { LANGS, PAGES, pathOf } from "../../lib/site/i18n"
import { Chrome } from "./chrome"

// The look rules of 2026-12-26, measured on the rendered pages against SITE_URL (a `next start` of the production
// build), at the five widths of the rule on connecting lines and in both themes:
// - a heading and its lead stand above their list or block, on the same left edge as its first item;
// - a chip under a text stands at least --text-chip-gap below the letters of the text's last line (the owner found
//   one about 4 px from its text), and as far as the others of its kind on the page;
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
      for (const [k, gs] of Object.entries(kinds)) if (Math.max(...gs) - Math.min(...gs) > 1) bad.push(k + ': gaps of one kind differ: ' + gs.map((g) => g.toFixed(1)).join(', '));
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
  it("shows one focus ring, on the outer field", async () => {
    const check = `(async () => {
      const bad = []; let n = 0;
      const ring = (e) => { const st = getComputedStyle(e); return (st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) > 0) || /\\d+px \\d+px \\d+px [1-9]/.test(st.boxShadow) && st.boxShadow !== 'none' };
      for (const i of document.querySelectorAll('input[type=search], input[type=text], input:not([type]), textarea')) {
        if (!i.getClientRects().length) continue;
        i.focus({ focusVisible: true });
        await new Promise((r) => setTimeout(r, 50));
        const field = i.closest('.docs-search, form, [role=search]') || i.parentElement;
        const rings = [i, ...field.querySelectorAll('*'), field].filter((e, k, a) => a.indexOf(e) === k && ring(e));
        n++;
        if (rings.length !== 1) bad.push(i.className + ': ' + rings.length + ' focus rings');
        i.blur();
      }
      return { n, bad };
    })()`
    await everywhere(both("docs"), check, [390, 1440], 1)
  })
})

describe("the header download control", () => {
  it("is one filled button named Download or Unduh, GitHub as an icon alone", async () => {
    const check = `(() => {
      const bad = [];
      const id = document.documentElement.lang.startsWith('id');
      const name = id ? 'Unduh' : 'Download';
      const head = document.querySelector('header');
      const dl = [...head.querySelectorAll('a[href$="/download"]')].filter((a) => !a.closest('.nav-links, nav'));
      for (const a of dl) {
        if (a.textContent.trim() !== name) bad.push('a download control says "' + a.textContent.trim() + '"');
        if (!a.matches('.btn-primary')) bad.push('a download control is not the filled button');
      }
      const shown = dl.filter((a) => a.getClientRects().length && !a.closest('dialog, [hidden]') && a.closest('.head-tools'));
      for (const a of shown) { const bg = getComputedStyle(a).backgroundColor; if (/rgba\\(.*, 0\\)$|transparent/.test(bg)) bad.push('the download button has no fill'); }
      const gh = head.querySelector('.head-tools a[href*="github.com"]');
      if (gh && gh.textContent.trim()) bad.push('GitHub in the header shows text "' + gh.textContent.trim() + '"');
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
        if (kin.length === 1 && !c.closest('.need-list, .limits-list, .docs-side') && c.getBoundingClientRect().width > wrap / 2 + 24) bad.push(c.className + ' stands alone ' + c.getBoundingClientRect().width.toFixed(0) + ' px wide');
      }
      return { n, bad };
    })()`
    await everywhere(ALL, check, [1440], 10)
  })
})

describe("a header tool's name (WCAG 1.4.13)", () => {
  // real pointer and key input over the protocol, at a width where the tools show and a pointer can hover
  const tip = (sel: string) => `(() => { const e = document.querySelector('${sel}'), s = getComputedStyle(e, '::after'); return { shown: s.visibility === 'visible' && s.opacity === '1', focus: document.activeElement === e } })()`
  const centre = (sel: string) => `(() => { const r = document.querySelector('${sel}').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, tipY: r.bottom + 14, tipX: r.right - 6 } })()`
  const TOOLS = [".head-tools .tool-lang", ".head-tools .theme-btn", '.head-tools a[href*="github.com"]']
  for (const lang of LANGS)
    for (const theme of THEMES)
      it(`${lang} ${theme}: shows on hover, stays while the pointer moves onto it, closes on Escape without moving the focus`, async () => {
        const tab = await chrome.open(SITE + pathOf(lang, "home"), { width: 1440, theme })
        const wait = () => new Promise((r) => setTimeout(r, 250))
        const move = (x: number, y: number) => tab.send("Input.dispatchMouseEvent", { type: "mouseMoved", x, y })
        const key = (type: string) => tab.send("Input.dispatchKeyEvent", { type, key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 })
        try {
          for (const sel of TOOLS) {
            const p = await tab.ev<{ x: number; y: number; tipX: number; tipY: number }>(centre(sel))
            await move(5, 400)
            await wait()
            expect((await tab.ev<{ shown: boolean }>(tip(sel))).shown, `${sel}: shown before hover`).toBe(false)
            await move(p.x, p.y)
            await wait()
            expect((await tab.ev<{ shown: boolean }>(tip(sel))).shown, `${sel}: not shown on hover`).toBe(true)
            await move(p.x, p.y + 20)
            await move(p.tipX, p.tipY)
            await wait()
            expect((await tab.ev<{ shown: boolean }>(tip(sel))).shown, `${sel}: closes when the pointer moves onto it`).toBe(true)
            await key("keyDown")
            await key("keyUp")
            await wait()
            expect((await tab.ev<{ shown: boolean }>(tip(sel))).shown, `${sel}: Escape does not close it on hover`).toBe(false)
            await move(5, 400)
            await wait()
            // keyboard: focus shows it, Escape closes it and the focus stays
            await tab.ev(`document.querySelector('${sel}').focus({ focusVisible: true })`)
            await wait()
            expect((await tab.ev<{ shown: boolean }>(tip(sel))).shown, `${sel}: not shown on focus`).toBe(true)
            await key("keyDown")
            await key("keyUp")
            await wait()
            expect(await tab.ev(tip(sel)), `${sel}: Escape on focus`).toEqual({ shown: false, focus: true })
            await tab.ev(`document.activeElement.blur()`)
          }
        } finally {
          await tab.close()
        }
      })
})
