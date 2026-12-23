import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { LANGS, PAGES, pathOf } from "../../lib/site/i18n"
import { Chrome, type Tab } from "./chrome"

// What the browser computed for the labels of the pictures, against SITE_URL (a `next start` of the production
// build). Seen on the sister product's site: labels laid over the parts and lines of a picture, and a word cut
// by a part. A label (a chip) stands clear of the art: no part, line or other label under it, inside its
// picture's box; where it stands on the picture, an upright leader runs from its part to the chip's edge (the
// middle of it, or for a side chip the straight part of its bottom edge near the end); where the page is too
// narrow, it lines up under the picture as a key and its leader is hidden.
// The cops site's label and margin tests read SVG text; zoyya's labels are HTML chips, so this reads chips.

const SITE = process.env.SITE_URL
if (!SITE) throw new Error("SITE_URL is not set: start the built site (next start) and point SITE_URL at it")

const WIDTHS = [1440, 1280, 1200, 1024, 820, 390]
const THEMES = ["light", "dark"] as const

let chrome: Chrome
beforeAll(async () => {
  chrome = await Chrome.start()
})
afterAll(async () => {
  await chrome?.stop()
})

type Found = { chips: number; leaders: number; bad: string[] }

/** Every problem of every label on the page, in words. */
const CHECK = `(async () => {
  const bad = []; let chips = 0, leaders = 0;
  // a leader shown on any picture, with or without labels, ends on a shown label of its own
  for (const svg of document.querySelectorAll('svg[data-art]')) {
    const holder = svg.closest('.art');
    for (const l of svg.querySelectorAll('[data-leader]')) {
      const st = getComputedStyle(l);
      if (st.display === 'none' || st.visibility === 'hidden' || st.opacity === '0') continue;
      const c = holder && holder.querySelector('.chip[data-chip="' + l.dataset.leader + '"]');
      if (!c || getComputedStyle(c).display === 'none') bad.push(svg.dataset.art + ' ' + l.dataset.leader + ': a leader with no label');
    }
  }
  for (const art of document.querySelectorAll('.art')) {
    const box = art.closest('.stage, .pic');
    box.scrollIntoView({ block: 'center' });
    await new Promise((r) => setTimeout(r, 150));
    const b = box.getBoundingClientRect();
    const name = art.dataset.art;
    const shown = [...art.querySelectorAll('.chip')].filter((c) => getComputedStyle(c).display !== 'none');
    const rects = shown.map((c) => c.getBoundingClientRect());
    const blocks = [...box.querySelectorAll('.stage-note, .pause')].filter((e) => getComputedStyle(e).display !== 'none').map((e) => e.getBoundingClientRect());
    const leaderOf = (c) => art.querySelector('[data-leader="' + c.dataset.chip + '"]');
    // the label is whole and inside its picture's box
    shown.forEach((c, i) => {
      chips++;
      const r = rects[i];
      if (r.left < b.left + 7.5 || r.right > b.right - 7.5 || r.top < b.top + 7.5 || r.bottom > b.bottom - 7.5) bad.push(name + ' ' + c.dataset.chip + ': past the edge of its box (' + [r.left - b.left, r.top - b.top, b.right - r.right, b.bottom - r.bottom].map(Math.round) + ')');
      if (c.scrollWidth > c.clientWidth + 1) bad.push(name + ' ' + c.dataset.chip + ': a word is cut');
      rects.forEach((o, j) => { if (j > i && r.left < o.right + 6 && r.right > o.left - 6 && r.top < o.bottom + 6 && r.bottom > o.top - 6) bad.push(name + ' ' + c.dataset.chip + ': touches ' + shown[j].dataset.chip) });
      for (const o of blocks) if (r.left < o.right + 6 && r.right > o.left - 6 && r.top < o.bottom + 6 && r.bottom > o.top - 6) bad.push(name + ' ' + c.dataset.chip + ': touches the note or the pause control');
    });
    // what lies under each label and along each leader, with the labels and leaders out of the way
    const hide = [...art.querySelectorAll('.chip, [data-leader], [data-leader-dot]')];
    const was = hide.map((e) => e.style.visibility);
    hide.forEach((e) => (e.style.visibility = 'hidden'));
    const drawn = (x, y) => { const e = document.elementFromPoint(x, y); return e && art.contains(e) && e.closest('svg') && e.tagName !== 'svg' ? e : null; };
    shown.forEach((c, i) => {
      const r = rects[i];
      let under = null;
      for (let y = r.top - 4; y <= r.bottom + 4 && !under; y += 2) for (let x = r.left - 4; x <= r.right + 4 && !under; x += 2) under = drawn(x, y);
      if (under) bad.push(name + ' ' + c.dataset.chip + ': lies over the picture (' + (under.closest('[data-part]')?.dataset.part || under.closest('[data-ground]') ? 'a part or the ground' : under.getAttribute('data-link') ? 'a line' : under.tagName) + ')');
      const l = leaderOf(c);
      const static_ = getComputedStyle(c).position === 'static';
      const lshown = l && getComputedStyle(l).display !== 'none';
      if (static_) { if (lshown) bad.push(name + ' ' + c.dataset.chip + ': a key under the picture keeps its leader'); return; }
      if (!lshown) { bad.push(name + ' ' + c.dataset.chip + ': on the picture with no leader'); return; }
      leaders++;
      const lr = l.getBoundingClientRect();
      const x = lr.left + lr.width / 2, top = lr.top, bottom = lr.bottom;
      const down = c.classList.contains('down');
      const tip = down ? [x, bottom] : [x, top];
      const side = ['up', 'down', 'left', 'right'].find((s) => c.classList.contains(s));
      // a side label meets its leader on the straight part of its bottom edge, 24 px from its end
      const at = { up: [r.left + r.width / 2, r.bottom], down: [r.left + r.width / 2, r.top], left: [r.right - 24, r.bottom], right: [r.left + 24, r.bottom] }[side];
      if (Math.hypot(at[0] - tip[0], at[1] - tip[1]) > 2) bad.push(name + ' ' + c.dataset.chip + ': its leader ends ' + Math.hypot(at[0] - tip[0], at[1] - tip[1]).toFixed(1) + ' px from the label');
      // the leader stands on its part, then runs over empty ground to the label
      const from = down ? top : bottom, dir = down ? 1 : -1;
      let left = false;
      for (let t = 0; t <= bottom - top; t += 1) {
        const y = from + dir * t;
        const hit = drawn(x, y) || drawn(x - 2, y) || drawn(x + 2, y);
        if (!hit) left = true;
        else if (left && Math.abs(y - (down ? bottom : top)) > 2) { bad.push(name + ' ' + c.dataset.chip + ': its leader crosses the picture at ' + Math.round(y - b.top)); break; }
      }
      rects.forEach((o, j) => { if (j !== i && x > o.left - 4 && x < o.right + 4 && bottom > o.top && top < o.bottom) bad.push(name + ' ' + c.dataset.chip + ': its leader runs under ' + shown[j].dataset.chip) });
    });
    hide.forEach((e, k) => (e.style.visibility = was[k]));
  }
  return { chips, leaders, bad };
})()`

describe("a label of a picture", () => {
  for (const motion of [false, true])
    it(`stands clear of the art, on its leader or in the key (motion ${motion ? "on" : "reduced"})`, async () => {
      let chips = 0, leaders = 0
      for (const lang of LANGS)
        for (const theme of THEMES)
          for (const width of WIDTHS)
            for (const page of PAGES) {
              const tab: Tab = await chrome.open(SITE + pathOf(lang, page), { width, theme, motion })
              try {
                const r = await tab.ev<Found>(CHECK)
                chips += r.chips
                leaders += r.leaders
                expect(r.bad, `${pathOf(lang, page)} ${width}px ${theme}: ${r.bad.join("; ")}`).toEqual([])
              } finally {
                await tab.close()
              }
            }
      expect(chips).toBeGreaterThan(50)
      expect(leaders).toBeGreaterThan(20)
    })
})
