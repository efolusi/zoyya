#!/usr/bin/env node
// The isometric pictures of the site, drawn as SVG: the generator of the approved design of 2026-12-22, with
// the fixes of the illustration check of that day:
// the sensor's web program is a globe and its lines only show and log (they never stop), and the compare
// picture gives every firewall its gate and draws what zoyya adds.
// The world: a person's own computer, the programs on it, the zoyya gate (the Z of the logo) the
// connections pass through, the hosts outside, and the record of every decision.
//
//   node tools/art.mjs
//
// Writes components/site/art-data.ts: each scene's SVG (colours as CSS variables of components/site/site.css)
// and its width-to-height ratio; components/site/art.css: the ratio of each picture's frame and the place of
// each label, at the top of its leader; and test/art-scenes.json: what each scene drew, in 3-D, for the tests.
// The files are generated: change this script, run it, and commit them all.
//
// A link (test/art.test.ts holds them to it; the eye at 2x decides): it lies on the ground and runs from the
// centre of one part's footprint to the centre of the other's, along the two ground axes with one bend at most.
// It is painted before every part, so each part hides its end and the line goes in under one part and comes
// out under the other. It crosses no third part (the gate's opening is a way through, not a part) and shows at
// least four dashes between its two parts. A label stands clear of the art on an upright leader from the middle
// of its part's top.
import { writeFileSync } from 'node:fs';
const SCENES = {};
// What each scene drew, in 3-D: the solids of each part, the two parts and the points of each link, and the part
// and points of each leader.
const RECORDS = {};

const C = Math.cos(Math.PI / 6), S = 0.5;
const SW = 1.4;
const N = { top: 'var(--illo-top)', left: 'var(--illo-left)', right: 'var(--illo-right)' };
const Z = { top: 'var(--z-top)', left: 'var(--z-left)', right: 'var(--z-right)' };
const SL = { top: 'var(--illo-slab)', left: 'var(--illo-left)', right: 'var(--illo-right)' };
const KR = { top: 'var(--z-right)', left: 'var(--z-deep)', right: 'var(--z-deep)' };
const DK = 'var(--surface-code)';
const OK = 'var(--ok)', ASK = 'var(--ask)', DENY = 'var(--deny)', ACC = 'var(--z-line)';

// The footprint of a part: its box in the drawing's own coordinates, and the middles of its faces.
const fp = (x, y, z, w, dd, h) => ({ x1: x, x2: x + w, y1: y, y2: y + dd, z1: z, z2: z + h, xm: x + w / 2, ym: y + dd / 2 });

// The points of a link from the centre of A's footprint to the centre of B's at height z: straight when the
// centres line up, else with one bend, the first leg along x (`via: 'x'`) or along y (`via: 'y'`).
function route(A, B, z, via) {
  const a = [A.xm, A.ym, z], b = [B.xm, B.ym, z];
  if (A.xm === B.xm || A.ym === B.ym) return [a, b];
  if (via === 'x') return [a, [B.xm, A.ym, z], b];
  if (via === 'y') return [a, [A.xm, B.ym, z], b];
  throw new Error(`the link from ${A.part} to ${B.part} needs a bend: say via 'x' or 'y'`);
}

// The convex hull of points on screen, and whether a point lies inside one.
function hull(pts) {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (l) => { const h = []; for (const q of l) { while (h.length >= 2 && cross(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); };
  return [...half(s), ...half([...s].reverse())];
}
function insideHull(q, h) {
  for (let i = 0; i < h.length; i++) { const a = h[i], b = h[(i + 1) % h.length]; if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) < 0) return false; }
  return true;
}

function scene(o = {}) {
  const items = [], pts = [], labels = {}, linkItems = [];
  const rec = { swap: !!o.swap, solids: [], links: [], leaders: [], openings: [], ground: [] };
  const names = [];
  const grounds = new Set();
  const solid = (x, y, z, w, dd, h, round = false) => { if (names.length) rec.solids.push({ part: names.at(-1), x, y, z, w, d: dd, h, ...(round ? { round } : {}) }); };
  const sw = !!o.swap;
  const f = (n) => Math.round(n * 10) / 10;
  const p = (x, y, z) => { const q = sw ? [(y - x) * C, (x + y) * S - z] : [(x - y) * C, (x + y) * S - z]; pts.push(q); return q; };
  const d = (ps, close) => 'M' + ps.map((q) => f(q[0]) + ' ' + f(q[1])).join(' L') + (close ? ' Z' : '');
  const poly = (ps, fill, extra = '') => items.push(`<path d="${d(ps, true)}" fill="${fill}"${extra}/>`);
  const line = (a, b, stroke = 'var(--illo-ink)', w = SW, extra = '') => items.push(`<path d="${d([a, b])}" stroke="${stroke}" stroke-width="${w}"${extra}/>`);
  const pl = (ps, stroke, w = SW, extra = '') => items.push(`<path d="${d(ps)}" fill="none" stroke="${stroke}" stroke-width="${w}"${extra}/>`);
  const dot = (q, r, fill, ring = false) => items.push(`<circle cx="${f(q[0])}" cy="${f(q[1])}" r="${r}" fill="${fill}"${ring ? '' : ' stroke="none"'}/>`);
  const box = (x, y, z, w, dd, h, c = N) => {
    solid(x, y, z, w, dd, h);
    const t = z + h;
    poly([p(x, y, t), p(x + w, y, t), p(x + w, y + dd, t), p(x, y + dd, t)], c.top);
    poly([p(x + w, y, z), p(x + w, y + dd, z), p(x + w, y + dd, t), p(x + w, y, t)], sw ? c.left : c.right);
    poly([p(x, y + dd, z), p(x + w, y + dd, z), p(x + w, y + dd, t), p(x, y + dd, t)], sw ? c.right : c.left);
    return fp(x, y, z, w, dd, h);
  };
  const slab = (x, y, w, dd, h = 8, c = SL, z = 0) => { items.push('<g data-ground="">'); box(x, y, z - h, w, dd, h, c); items.push('</g>'); };
  // a part: what a link joins and a label names (test/art.test.ts reads data-part).
  // `ground`: a layer that lies under the ground the links run on (the hero's kernel): drawn as ground, recorded
  // as a part for the label that names it.
  const part = (name, fn, { ground = false } = {}) => {
    items.push(ground ? `<g data-ground="${name}">` : `<g data-part="${name}">`);
    names.push(name);
    const r = fn();
    names.pop();
    items.push('</g>');
    if (ground) {
      grounds.add(name);
      rec.ground.push(name);
    }
    return r && typeof r === 'object' && !Array.isArray(r) ? { ...r, part: name } : r;
  };
  const cyl = (cx, cy, z, r, h, c = N, rings = 0) => {
    const rx = r * C * Math.SQRT2, ry = r * S * Math.SQRT2;
    solid(cx - r, cy - r, z, 2 * r, 2 * r, h, true);
    const tq = p(cx, cy, z + h), bq = p(cx, cy, z);
    items.push(`<path d="M${f(tq[0] - rx)} ${f(tq[1])} L${f(bq[0] - rx)} ${f(bq[1])} A${f(rx)} ${f(ry)} 0 0 0 ${f(bq[0] + rx)} ${f(bq[1])} L${f(tq[0] + rx)} ${f(tq[1])} Z" fill="${c.right}"/>`);
    for (let i = 1; i <= rings; i++) { const yq = p(cx, cy, z + (h * i) / (rings + 1)); items.push(`<path d="M${f(yq[0] - rx)} ${f(yq[1])} A${f(rx)} ${f(ry)} 0 0 0 ${f(yq[0] + rx)} ${f(yq[1])}" fill="none"/>`); }
    items.push(`<ellipse cx="${f(tq[0])}" cy="${f(tq[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${c.top}"/>`);
    pts.push([tq[0] - rx, tq[1] - ry], [bq[0] + rx, bq[1] + ry]);
    return { ...fp(cx - r, cy - r, z, 2 * r, 2 * r, h), top: [cx, cy, z + h] };
  };
  // A link, painted in the layer under the parts (linkLayer marks where): a dashed line the flow of site.css
  // runs on, from the centre of A's footprint to the centre of B's.
  const links = [];
  // `stop`: the link is refused where it reaches B: a mark in its colour stands where it goes in under B,
  // painted after the parts so it shows on B's edge.
  const link = (A, B, stroke, { z = 0, via, stop = false } = {}) => {
    const ws = route(A, B, z, via);
    rec.links.push({ from: A.part, to: B.part, pts: ws });
    links.push({ ws, stroke, stop, name: `${A.part} ${B.part}`, at: linkItems.length });
    linkItems.push(null); // drawn in out(), once every part that hides it is known
  };
  // The outline on screen of every solid painted after the links: the hull of its corners (a round solid: of
  // its two rims).
  const hulls = () => rec.solids.filter((s) => !grounds.has(s.part)).map((s) => {
    const q = [];
    if (s.round) for (let i = 0; i < 32; i++) { const a = (i * Math.PI) / 16, [cx, cy, r] = [s.x + s.w / 2, s.y + s.d / 2, s.w / 2]; for (const z of [s.z, s.z + s.h]) q.push(p(cx + r * Math.cos(a), cy + r * Math.sin(a), z)); }
    else for (const dx of [0, s.w]) for (const dy of [0, s.d]) for (const dz of [0, s.h]) q.push(p(s.x + dx, s.y + dy, s.z + dz));
    return hull(q);
  });
  // The dashes of a link at rest: a dash comes out from under the part it leaves, a dash turns each bend
  // whole, and a dash goes in under the part it reaches; the gaps between stretch a little to fit. (While the
  // flow runs, site.css lays the plain 5 6 pattern over it.)
  const dashes = (ws, hs) => {
    const q = ws.map(([x, y, z]) => p(x, y, z));
    const legs = q.slice(1).map((b, i) => Math.hypot(b[0] - q[i][0], b[1] - q[i][1]));
    const L = legs.reduce((a, b) => a + b, 0);
    const at = (t) => { let i = 0; while (i < legs.length - 1 && t > legs[i]) t -= legs[i++]; const a = q[i], b = q[i + 1], k = t / legs[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
    const hidden = (t) => hs.some((h) => insideHull(at(t), h));
    let s0 = 0, e0 = L;
    while (s0 < L && hidden(s0)) s0 += 0.25;
    while (e0 > 0 && hidden(e0)) e0 -= 0.25;
    // stretches between the marks: from just under the first part, round each bend, to just under the last
    const marks = [Math.max(0, s0 - 2)];
    let acc = 0;
    for (let i = 0; i < legs.length - 1; i++) { acc += legs[i]; marks.push(acc); }
    marks.push(Math.min(L, e0 + 2));
    const out = [0, marks[0]]; // nothing under the first part
    const fill = (a, b, lead, tail) => {
      // dashes of 5 and gaps near 6 from a to b; `lead`/`tail`: a dash starts at a / ends at b
      const len = b - a;
      const n = Math.max(1, Math.round((len + (lead && tail ? 6 : lead || tail ? 0 : -6)) / 11));
      const gapsN = lead && tail ? n - 1 : lead || tail ? n : n + 1;
      const g = (len - n * 5) / Math.max(1, gapsN);
      const r = [];
      if (!lead) r.push(['g', g]);
      for (let i = 0; i < n; i++) { r.push(['d', 5]); if (i < n - 1 || !tail) r.push(['g', g]); }
      return r;
    };
    const C2 = 3.5; // half the dash that turns a bend
    const seq = [];
    for (let i = 0; i < marks.length - 1; i++) {
      const a = marks[i] + (i ? C2 : 0), b = marks[i + 1] - (i < marks.length - 2 ? C2 : 0);
      seq.push(...fill(a, b, i === 0, i === marks.length - 2));
      if (i < marks.length - 2) seq.push(['d', 2 * C2]);
    }
    // the SVG list starts with a dash: merge neighbours of one kind, then pair them up
    const m = [];
    for (const [k, v] of seq) { if (m.length && m.at(-1)[0] === k) m.at(-1)[1] += v; else m.push([k, v]); }
    if (m[0][0] === 'g') { out[1] += m.shift()[1]; }
    for (const [k, v] of m) out.push(v);
    if (out.length % 2) out.push(L); else out[out.length - 1] += L;
    return { dash: out.map((v) => Math.max(0, f(v))).join(' '), end: at(e0) };
  };
  const linkLayer = () => items.push('<!--links-->');
  // a pulse travelling a link: a ring in the link's colour
  const pulse = (x, y, z, col) => { const q = p(x, y, z); linkItems.push(`<circle data-cap="" cx="${f(q[0])}" cy="${f(q[1])}" r="5.5" fill="${col}"/><circle data-cap="" cx="${f(q[0])}" cy="${f(q[1])}" r="2.2" fill="var(--illo-top)" stroke="none"/>`); return q; };
  // A label's leader: an upright line from the middle of its part's top (`at`, or a point the part gives) to the
  // label, with a dot where it stands. The label sits at the top (or, `down`, the bottom) of it; art.css places
  // it there.
  const leader = (name, P, len = 30, { down = false, at3 = P.top } = {}) => {
    const at = p(...at3);
    rec.leaders.push({ label: name, part: P.part, pts: [at3, [at3[0], at3[1], at3[2] + (down ? -len : len)]] });
    // the tip stays out of the picture's box: the label stands outside the art (the SVG shows its overflow)
    const tip = [at[0], at[1] + (down ? len : -len)];
    items.push(`<path data-leader="${name}" d="M${f(at[0])} ${f(at[1])} L${f(tip[0])} ${f(tip[1])}" stroke="var(--illo-ink)" stroke-width="1.2"/><circle data-leader-dot="${name}" cx="${f(at[0])}" cy="${f(at[1])}" r="2.2" fill="var(--illo-ink)" stroke="none"/>`);
    labels[name] = tip;
  };
  // a laptop: base, keyboard, dark screen on its far (y) edge with coloured rows
  const laptop = (x, y, z, w, dd) => {
    box(x, y, z, w, dd, 3, N);
    poly([p(x + 5, y + 8, z + 3), p(x + w - 5, y + 8, z + 3), p(x + w - 5, y + dd - 12, z + 3), p(x + 5, y + dd - 12, z + 3)], 'var(--illo-slab)');
    const H = dd * 0.92, tilt = 8, P = (u, v) => p(x + u, y - (tilt * v) / H, z + 3 + v);
    poly([P(0, 0), P(w, 0), P(w, H), P(0, H)], DK);
    const rows = [[0.12, 0.5, ACC], [0.12, 0.78, 'var(--code-dim)'], [0.12, 0.4, OK], [0.12, 0.66, 'var(--code-dim)'], [0.12, 0.3, DENY]];
    rows.forEach(([a, b, col], i) => { const v = H - 9 - i * ((H - 16) / rows.length); line(P(w * a, v), P(w * b, v), col, 2.2); });
    return fp(x, y, z, w, dd, 3);
  };
  // a program on the computer: a small box with a glyph on its top. The glyph lies in the plane of the top face,
  // centred on it, drawn in the face's own 22 by 22 units and laid there by a matrix (its strokes keep their
  // width).
  const program = (x, y, kind, c = N) => {
    box(x, y, 0, 22, 22, 14, c);
    const [e, g] = p(x, y, 14);
    const m = sw ? [-C, S, C, S] : [C, S, -C, S];
    const v = ' vector-effect="non-scaling-stroke"';
    const glyph = {
      term: `<path d="M6 7 L10 11 L6 15" stroke-width="1.6"${v}/><path d="M12 15 H17" stroke-width="1.6"${v}/>`,
      pkg: `<path d="M5 11 L11 5 L17 11 L11 17 Z" stroke-width="1.3"${v}/><path d="M11 5 V17" stroke-width="1.1"${v}/>`,
      agent: `<circle cx="8" cy="9.5" r="1.9" fill="var(--illo-ink)" stroke="none"/><circle cx="14" cy="9.5" r="1.9" fill="var(--illo-ink)" stroke="none"/><path d="M6 12.5 L11 15.5 L16 12.5" stroke-width="1.3"${v}/>`,
      // a browser: a globe with its meridian and its equator (never a slashed circle, which reads as a ban sign)
      web: `<circle cx="11" cy="11" r="6" stroke-width="1.3"${v}/><ellipse cx="11" cy="11" rx="2.6" ry="6" stroke-width="1.1"${v}/><path d="M5 11 H17" stroke-width="1.1"${v}/>`,
    }[kind];
    items.push(`<g data-glyph="" transform="matrix(${m.map((n) => Math.round(n * 1000) / 1000).join(' ')} ${f(e)} ${f(g)})" fill="none">${glyph}</g>`);
    return { ...fp(x, y, 0, 22, 22, 14), top: [x + 11, y + 11, 14] };
  };
  // the zoyya gate: two olive pillars, a lintel carrying the Z with its broken diagonal, a light curtain.
  // `zoyya = false` draws the gate of another firewall: neutral, with no mark of zoyya on it.
  const gate = (gx, y1, y2, pw = 14, h = 70, zoyya = true) => {
    if (!zoyya) {
      items.push('<g data-gate="neutral"></g>');
      box(gx, y1, 0, pw, pw, h, N);
      box(gx, y2, 0, pw, pw, h, N);
      box(gx - 2, y1 - 2, h, pw + 4, y2 - y1 + pw + 4, 10, N);
      return { top: p(gx + pw / 2, (y1 + y2 + pw) / 2, h + 10) };
    }
    box(gx, y1, 0, pw, pw, h, Z);
    const xm = gx + pw / 2;
    // the opening between the pillars, under the lintel: the one way through a part a link may take
    rec.openings.push({ part: names.at(-1), x1: gx, x2: gx + pw, y1: y1 + pw, y2, z1: 0, z2: h });
    poly([p(xm, y1 + pw, 0), p(xm, y2, 0), p(xm, y2, h - 2), p(xm, y1 + pw, h - 2)], 'var(--z-curtain)', ' data-pass="" stroke="var(--z-line)" stroke-opacity="0.45" stroke-dasharray="3 4"');
    box(gx, y2, 0, pw, pw, h, Z);
    // the lintel stands over the opening: a link that passes the opening may show under it (data-lintel)
    items.push('<g data-lintel="">');
    box(gx - 2, y1 - 2, h, pw + 4, y2 - y1 + pw + 4, 16, Z);
    // the Z on the lintel's right face (plane x = gx + pw + 2): top bar, broken diagonal, bottom bar
    const xf = gx + pw + 2, ym = (y1 + y2 + pw) / 2, zb = h + 3;
    const Q = (dy, dz) => p(xf, ym + dy, zb + dz);
    const ink = 'var(--z-mark)';
    pl([Q(-9, 10), Q(9, 10)], ink, 2.4);
    pl([Q(9, 10), Q(2, 6)], ink, 2.4);
    pl([Q(-2, 4), Q(-9, 0)], ink, 2.4);
    pl([Q(-9, 0), Q(9, 0)], ink, 2.4);
    items.push('</g>');
    return { top: p(gx + pw / 2, ym, h + 16) };
  };
  // a host outside: a tower with slots, or a globe on a plinth
  const tower = (x, y, h, c = N, led = OK) => {
    box(x, y, 0, 26, 26, h, c);
    for (let i = 1; i <= 3; i++) { const zz = (h * i) / 4; line(p(x + 26, y + 4, zz), p(x + 26, y + 22, zz)); dot(p(x + 26, y + 19, zz + 4), 1.7, i === 3 ? led : 'var(--illo-ink)'); }
    return { ...fp(x, y, 0, 26, 26, h), top: [x + 13, y + 13, h] };
  };
  const globe = (x, y, r = 16, c = N) => {
    box(x - r, y - r, 0, r * 2, r * 2, 6, SL);
    const ce = p(x, y, 6 + r * 1.25);
    solid(x - r, y - r, 6, r * 2, r * 2, r * 2.4, true); // the ball, as a round solid whose top is the ball's top
    items.push(`<circle cx="${f(ce[0])}" cy="${f(ce[1])}" r="${f(r * 1.15)}" fill="${c.top}"/>`);
    items.push(`<ellipse cx="${f(ce[0])}" cy="${f(ce[1])}" rx="${f(r * 1.15)}" ry="${f(r * 0.45)}" fill="none" stroke-width="1.1"/>`);
    items.push(`<ellipse cx="${f(ce[0])}" cy="${f(ce[1])}" rx="${f(r * 0.5)}" ry="${f(r * 1.15)}" fill="none" stroke-width="1.1"/>`);
    pts.push([ce[0] - r * 1.2, ce[1] - r * 1.2], [ce[0] + r * 1.2, ce[1] + r * 1.2]);
    return { ...fp(x - r, y - r, 0, r * 2, r * 2, 6), top: [x, y, 6 + r * 2.4] };
  };
  // a decision held at the gate: a small amber diamond with a question tick
  const held = (x, y) => ({ ...box(x - 5, y - 5, 0, 10, 10, 12, { top: ASK, left: 'var(--ask-deep)', right: 'var(--ask-deep)' }), top: [x, y, 12] });
  // a stop at the gate: a red bar across the path
  const stop = (x, y) => ({ ...box(x - 3, y - 12, 0, 6, 24, 9, { top: DENY, left: 'var(--deny-deep)', right: 'var(--deny-deep)' }), top: [x, y, 9] });
  // one record of the log: a flat block with two text bars
  const record = (x, y, z = 0, w = 34, dd = 20, c = N) => {
    box(x, y, z, w, dd, 6, c);
    line(p(x + 4, y + 6, z + 6), p(x + w - 8, y + 6, z + 6), 'var(--illo-ink)', 1);
    line(p(x + 4, y + 12, z + 6), p(x + w - 14, y + 12, z + 6), 'var(--illo-ink)', 1);
    return { ...fp(x, y, z, w, dd, 6), top: [x + w / 2, y + dd / 2, z + 6] };
  };
  // a sheet of paper (rules.toml) lying on a slab, with rows
  const sheet = (x, y, z, w, dd, rows = 6, col = ACC) => {
    box(x, y, z, w, dd, 2, N);
    for (let i = 0; i < rows; i++) { const yy = y + 6 + i * ((dd - 10) / rows); line(p(x + 6, yy, z + 2), p(x + 6 + (i % 3 === 0 ? w * 0.3 : w * 0.62), yy, z + 2), i % 3 === 0 ? col : 'var(--illo-ink)', i % 3 === 0 ? 1.8 : 1); }
    return fp(x, y, z, w, dd, 2);
  };
  const phone = (x, y, z = 0) => {
    box(x, y, z, 18, 32, 3, N);
    poly([p(x + 2, y + 3, z + 3), p(x + 16, y + 3, z + 3), p(x + 16, y + 29, z + 3), p(x + 2, y + 29, z + 3)], DK);
    line(p(x + 5, y + 8, z + 3), p(x + 12, y + 8, z + 3), ACC, 1.8);
    line(p(x + 5, y + 13, z + 3), p(x + 13, y + 13, z + 3), 'var(--code-dim)', 1.4);
    return fp(x, y, z, 18, 32, 3);
  };
  const cloud = (x, y, z) => {
    const ce = p(x, y, z);
    items.push(`<path d="M${f(ce[0] - 26)} ${f(ce[1] + 10)} a12 12 0 0 1 4 -23 a16 16 0 0 1 30 -4 a12 12 0 0 1 18 14 a10 10 0 0 1 -2 13 Z" fill="var(--illo-top)"/>`);
    pts.push([ce[0] - 32, ce[1] - 30], [ce[0] + 32, ce[1] + 14]);
    return [ce[0], ce[1] - 22];
  };
  // low walls round a square, with a gap on the +x wall from gapAt to gapAt+gapW (along y); each wall a part
  const fence = (x, y, w, dd, gapAt, gapW) => ({
    far: part('wall-far', () => box(x, y - 4, 0, w, 4, 12, Z)),
    left: part('wall-left', () => box(x - 4, y - 4, 0, 4, dd + 8, 12, Z)),
    back: part('wall-right-back', () => box(x + w, y - 4, 0, 4, gapAt - y + 4, 12, Z)),
    near: part('wall-near', () => box(x, y + dd, 0, w, 4, 12, Z)),
    front: part('wall-right-front', () => box(x + w, gapAt + gapW, 0, 4, y + dd + 4 - gapAt - gapW, 12, Z)),
  });
  const out = (name, pad = 14) => {
    const hs = hulls();
    for (const l of links) {
      const q = l.ws.map(([x, y, z]) => p(x, y, z));
      const { dash, end } = dashes(l.ws, hs);
      linkItems[l.at] = `<path data-link="${l.name}" class="flow-line" d="${d(q)}" fill="none" stroke="${l.stroke}" stroke-width="2.4" stroke-dasharray="${dash}"/>`;
      if (l.stop) items.push(`<circle data-cap="" data-stop="${l.name}" cx="${f(end[0])}" cy="${f(end[1])}" r="4" fill="${l.stroke}" stroke="none"/>`);
    }
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const minx = f(Math.min(...xs) - pad), maxx = Math.max(...xs) + pad, miny = f(Math.min(...ys) - pad), maxy = Math.max(...ys) + pad;
    const W = f(maxx - minx), H = f(maxy - miny);
    const body = items.join('').replace('<!--links-->', linkItems.join(''));
    if (linkItems.length && !items.includes('<!--links-->')) throw new Error(`${name}: links drawn with no linkLayer()`);
    const svg = `<svg viewBox="${minx} ${miny} ${W} ${H}" width="100%" height="100%" fill="none" stroke="var(--illo-ink)" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
    const l = {};
    for (const [k, q] of Object.entries(labels)) l[k] = { left: Math.round(((q[0] - minx) / W) * 10000) / 100, top: Math.round(((q[1] - miny) / H) * 10000) / 100 };
    SCENES[name] = { svg, ratio: f(W / H), exact: Math.round((W / H) * 10000) / 10000, labels: l };
    RECORDS[name] = rec;
    console.log(name, 'ratio', f(W / H), 'bytes', svg.length);
  };
  return { part, p, poly, line, pl, dot, box, slab, cyl, link, linkLayer, pulse, leader, laptop, program, gate, tower, globe, held, stop, record, sheet, phone, cloud, fence, out };
}

// 1. hero: the computer over its kernel layer, the gate, the hosts outside; three connections and their answers.
// Axes swapped and the computer at the high x: it stands front left, the hosts back right, the gate's Z reads
// the right way, and nothing hides the programs. Each program's connection runs from under it through the gate:
// npm's to github.com, the agent's to the question held at the gate, the terminal's to the bar that denies it.
{
  const s = scene({ swap: true });
  // the kernel layer under the computer, where the sensor sits: a part, as the sensor's label stands on it
  const kernel = s.part('kernel', () => s.box(166, -24, -44, 184, 214, 10, KR), { ground: true });
  s.slab(-4, -10, 124, 180, 10);             // outside
  s.slab(186, -10, 150, 180, 10);            // the computer
  s.linkLayer();
  const gh = s.part('github', () => s.globe(30, 22));
  const hostAsk = s.part('host-ask', () => s.tower(36, 74, 50, N, ASK));
  const hostDeny = s.part('host-deny', () => s.tower(36, 126, 36, N, DENY));
  s.part('log', () => { s.record(66, 160, 0); s.record(66, 160, 6); s.record(66, 160, 12, 34, 20, Z); });
  s.part('laptop', () => s.laptop(256, 60, 0, 62, 48));
  const npm = s.part('npm', () => s.program(218, 26, 'pkg'));
  const agent = s.part('agent', () => s.program(218, 78, 'agent'));
  const term = s.part('terminal', () => s.program(218, 130, 'term'));
  s.part('gate', () => s.gate(142, 12, 148, 12, 58));
  const hq = s.part('held', () => s.held(157, 89));
  const st = s.part('stop', () => s.stop(157, 141));
  s.link(npm, gh, OK, { via: 'x' }); // the bend lies under the globe's plinth
  s.pulse(92, 37, 0, OK);
  s.link(agent, hq, ASK);
  s.link(term, st, DENY);
  // The labels stand clear of the art (placed with the stage's room at 1280 px and up, art.css): the question
  // and the denial name the host each connection tried to reach, whose top is clear above.
  s.leader('seen', gh, 14);
  s.leader('ask', hostAsk, 97);
  s.leader('deny', hostDeny, 56);
  // the kernel's top lies under the computer: its label hangs from the middle of its front face
  s.leader('sensor', kernel, 60, { down: true, at3: [258, 190, -39] });
  s.out('hero');
}

// 2. sensor: programs on top, the kernel layer with a hook under each column, and the log: the sensor only
// sees and logs, so every line leaves in the one neutral colour and ends in the log.
{
  const s = scene();
  s.slab(0, 0, 150, 150, 10, KR, -40);
  s.slab(0, 0, 150, 150, 10, SL, 0);
  s.linkLayer();
  const progs = [[14, 14, 'web'], [62, 14, 'pkg'], [110, 14, 'agent'], [14, 62, 'term'], [62, 62, 'web'], [110, 62, 'term'], [14, 110, 'agent'], [62, 110, 'pkg'], [110, 110, 'web']];
  progs.forEach(([x, y, k], i) => s.part(`program-${i}`, () => s.program(x, y, k)));
  // hooks: olive cylinders on the kernel layer's front face, one under each column
  const hooks = [25, 73, 121].map((y) => s.part(`hook-${y}`, () => s.cyl(150, y, -50, 6, 8, Z)));
  const log = s.part('log', () => { s.record(212, 63, -50); s.record(212, 63, -44); return s.record(212, 63, -38, 34, 20, Z); });
  for (const h of hooks) s.link(h, log, ACC, { z: -50, via: 'x' });
  s.out('sensor');
}

// 3. run: a command inside a fence; one gap toward the one host it may reach. Its connection to github.com
// passes the gap; two others stop at the fence: one at the far wall, with the globe it tried to reach in line
// behind it, one at the right wall, with the second server it tried to reach in line beyond it. The laptop stands at the left of the fence, so the stopped lines leave it to
// the right, clear of its screen, and the line to github.com turns once toward the gap.
{
  const s = scene();
  s.slab(-16, -12, 288, 182, 8);
  s.linkLayer();
  const fence = s.fence(0, 0, 124, 120, 77, 30);
  const lap = s.part('laptop', () => s.laptop(4, 40, 0, 50, 44));
  // the second server stands farther back (smaller x + y), so it is painted first and github.com hides it
  s.part('host', () => s.tower(166, 49, 34));
  const gh = s.part('github', () => s.tower(244, 79, 76, Z, OK));
  s.part('globe', () => s.globe(62, -40, 14));
  s.link(lap, fence.far, DENY, { via: 'x', stop: true });
  s.link(lap, fence.back, DENY, { via: 'x', stop: true });
  s.link(lap, gh, OK, { via: 'y' });
  s.pulse(176, 92, 0, OK);
  s.leader('host', gh, 76);
  s.out('run');
}

// 4. record: the chain of records stepping up, each held to the one before by an olive joint, ending in the check.
// A joint is a bar on the line between the centres of two records, just under the lower one's top: it comes out
// of that record's side, shows across the gap and goes in under the next record (painted after it). The part of
// it inside the lower record is not drawn, as it could not be seen.
{
  const s = scene();
  s.slab(-10, -10, 270, 90, 8);
  const X = (i) => i * 54;
  let last;
  for (let i = 0; i < 5; i++) {
    const x = X(i), z = i * 6;
    last = s.part(`record-${i}`, () => {
      s.box(x, 10, 0, 34, 30, z, N);
      return s.record(x, 10, z, 34, 30, i === 4 ? Z : N);
    });
    if (i < 4) s.part(`joint-${i}`, () => s.box(x + 34, 23, z + 2, X(i + 1) + 17 - (x + 34), 4, 3, Z));
  }
  s.part('rules', () => s.sheet(20, 52, 0, 60, 24, 4));
  s.leader('audit', last, 48);
  s.out('record');
}

// 5. suite: zoyyad at the centre; a line runs out of it in each of the four ground directions and turns to its
// device: the command line, the Mac app, the iPad app and the phone app; the cloud shares the iPad's way out.
{
  const s = scene();
  s.slab(0, -20, 236, 240, 10);
  s.linkLayer();
  const cli = s.part('cli', () => s.laptop(28, 34, 0, 60, 44));
  const cl = s.part('cloud', () => { const b = s.box(200, -16, 0, 28, 28, 6, SL); s.cloud(214, -2, 16); return b; });
  const mac = s.part('mac', () => { const b = s.box(150, 36, 0, 40, 30, 4, N); s.laptop(150, 36, 4, 40, 28); return b; });
  const zd = s.part('daemon', () => s.cyl(110, 110, 0, 24, 22, Z, 1));
  const phone = s.part('phone', () => s.phone(42, 152, 0));
  const ipad = s.part('ipad', () => s.phone(160, 160, 0));
  s.link(zd, cli, ACC, { via: 'x' });
  s.link(zd, mac, ACC, { via: 'y' });
  s.link(zd, cl, ACC, { via: 'x' });
  s.link(zd, ipad, ACC, { via: 'x' });
  s.link(zd, phone, ACC, { via: 'y' });
  s.out('suite');
}

// 6. page pictures for the inner pages
{ // pricing: three plinths of rising height, the free one carries the laptop
  const s = scene();
  s.slab(-10, -10, 220, 90, 8);
  s.box(0, 10, 0, 56, 56, 10, Z); s.laptop(8, 26, 10, 40, 30);
  s.box(70, 10, 0, 56, 56, 22, N); s.box(78, 20, 22, 40, 30, 4, N); s.laptop(78, 20, 26, 40, 26);
  s.box(140, 10, 0, 56, 56, 34, N); s.cloud(168, 38, 52);
  s.out('pricing');
}
{ // security: a terminal's connection stopped at the gate, the curtain closed, the log behind the terminal
  const s = scene();
  s.slab(-10, -10, 200, 150, 8);
  s.linkLayer();
  const prog = s.part('terminal', () => s.program(112, 8, 'term'));
  s.part('log', () => { s.record(152, 0, 0); s.record(152, 0, 6); s.record(152, 0, 12, 34, 20, Z); });
  s.part('gate', () => s.gate(60, 10, 96, 14, 64));
  const st = s.part('stop', () => s.stop(84, 60));
  s.link(prog, st, ACC, { via: 'y' });
  s.out('security');
}
{ // download: the package beside the laptop, its contents going into it
  const s = scene();
  s.slab(-10, -10, 180, 150, 8);
  s.linkLayer();
  const lap = s.part('laptop', () => s.laptop(20, 50, 0, 70, 52));
  const pkg = s.part('package', () => { const b = s.box(110, 22, 0, 36, 36, 30, Z); s.pl([s.p(128, 22, 30), s.p(128, 40, 30), s.p(128, 58, 30)], 'var(--z-mark)', 1.4); return b; });
  s.link(pkg, lap, ACC, { via: 'y' });
  s.out('download');
}
{ // docs: sheets stacked beside a terminal
  const s = scene();
  s.slab(-10, -10, 190, 140, 8);
  s.sheet(10, 20, 0, 70, 90, 8); s.sheet(14, 24, 4, 70, 90, 8); s.sheet(18, 28, 8, 70, 90, 8, 'var(--ok)');
  s.laptop(100, 40, 0, 60, 46);
  s.out('docs');
}
{ // compare: three firewalls, each with its gate (the other two neutral, only zoyya's with the Z); the zoyya
  // island adds what is its own: the rule file, the command line and an AI agent beside it
  const s = scene();
  s.slab(0, 0, 70, 70, 8); s.slab(90, 0, 70, 70, 8); s.slab(180, 0, 84, 70, 8, Z);
  s.laptop(6, 24, 0, 38, 30); s.gate(52, 6, 50, 8, 34, false);
  s.laptop(96, 24, 0, 38, 30); s.gate(142, 6, 50, 8, 34, false);
  s.sheet(186, 4, 0, 26, 24, 4); s.program(186, 40, 'term'); s.program(214, 40, 'agent', Z);
  s.gate(244, 6, 50, 8, 34);
  s.out('compare');
}

const body = Object.entries(SCENES)
  .map(([name, v]) => `  ${name}: { ratio: ${v.ratio}, svg: ${JSON.stringify(v.svg)} },`)
  .join('\n');
writeFileSync(
  new URL('../components/site/art-data.ts', import.meta.url),
  `// Generated by tools/art.mjs. Do not edit: change the script and run it again.\n` +
    `export type Scene = { ratio: number; svg: string }\n\n` +
    `export const ART = {\n${body}\n} satisfies Record<string, Scene>\n\nexport type ArtName = keyof typeof ART\n`,
);
// art.css: a picture with labels sits in a frame of its own ratio (components/site/art.tsx), so a label's place
// in per cent of the frame is the top of its leader.
const css = Object.entries(SCENES)
  .flatMap(([name, v]) => [
    `.art[data-art="${name}"] {\n  --ratio: ${v.exact};\n  aspect-ratio: ${v.exact};\n}`,
    ...Object.entries(v.labels).map(([k, q]) => `.art[data-art="${name}"] .chip--${k} {\n  left: ${q.left}%;\n  top: ${q.top}%;\n}`),
  ])
  .join('\n');
writeFileSync(new URL('../test/art-scenes.json', import.meta.url), JSON.stringify(RECORDS) + '\n');
writeFileSync(new URL('../components/site/art.css', import.meta.url), `/* Generated by tools/art.mjs. Do not edit: change the script and run it again. */\n${css}\n`);
