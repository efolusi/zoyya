#!/usr/bin/env node
// The isometric pictures of the site, drawn as SVG: the generator of the approved design of 2026-12-22
// (raw-archive zoyya-page-2026-12-22, html/iso.mjs), with the fixes of the illustration check of that day:
// the sensor's web program is a globe and its lines only show and log (they never stop), and the compare
// picture gives every firewall its gate and draws what zoyya adds.
// The world: a person's own computer, the programs on it, the zoyya gate (the Z of the logo) the
// connections pass through, the hosts outside, and the record of every decision.
//
//   node tools/art.mjs
//
// Writes components/site/art-data.ts: each scene's SVG (colours as CSS variables of components/site/site.css),
// its width-to-height ratio and its label anchors in per cent. The file is generated: change this script,
// run it, and commit both.
import { writeFileSync } from 'node:fs';
const SCENES = {};

const C = Math.cos(Math.PI / 6), S = 0.5;
const SW = 1.4;
const N = { top: 'var(--illo-top)', left: 'var(--illo-left)', right: 'var(--illo-right)' };
const Z = { top: 'var(--z-top)', left: 'var(--z-left)', right: 'var(--z-right)' };
const SL = { top: 'var(--illo-slab)', left: 'var(--illo-left)', right: 'var(--illo-right)' };
const KR = { top: 'var(--z-right)', left: 'var(--z-deep)', right: 'var(--z-deep)' };
const DK = 'var(--surface-code)';
const OK = 'var(--ok)', ASK = 'var(--ask)', DENY = 'var(--deny)', ACC = 'var(--z-line)';

function scene(o = {}) {
  const items = [], pts = [], anchors = {};
  const sw = !!o.swap;
  const f = (n) => Math.round(n * 10) / 10;
  const p = (x, y, z) => { const q = sw ? [(y - x) * C, (x + y) * S - z] : [(x - y) * C, (x + y) * S - z]; pts.push(q); return q; };
  const d = (ps, close) => 'M' + ps.map((q) => f(q[0]) + ' ' + f(q[1])).join(' L') + (close ? ' Z' : '');
  const poly = (ps, fill, extra = '') => items.push(`<path d="${d(ps, true)}" fill="${fill}"${extra}/>`);
  const line = (a, b, stroke = 'var(--illo-ink)', w = SW, extra = '') => items.push(`<path d="${d([a, b])}" stroke="${stroke}" stroke-width="${w}"${extra}/>`);
  const pl = (ps, stroke, w = SW, extra = '') => items.push(`<path d="${d(ps)}" fill="none" stroke="${stroke}" stroke-width="${w}"${extra}/>`);
  const dot = (q, r, fill, ring = false) => items.push(`<circle cx="${f(q[0])}" cy="${f(q[1])}" r="${r}" fill="${fill}"${ring ? '' : ' stroke="none"'}/>`);
  const box = (x, y, z, w, dd, h, c = N) => {
    const t = z + h;
    poly([p(x, y, t), p(x + w, y, t), p(x + w, y + dd, t), p(x, y + dd, t)], c.top);
    poly([p(x + w, y, z), p(x + w, y + dd, z), p(x + w, y + dd, t), p(x + w, y, t)], sw ? c.left : c.right);
    poly([p(x, y + dd, z), p(x + w, y + dd, z), p(x + w, y + dd, t), p(x, y + dd, t)], sw ? c.right : c.left);
  };
  const slab = (x, y, w, dd, h = 8, c = SL, z = 0) => box(x, y, z - h, w, dd, h, c);
  const cyl = (cx, cy, z, r, h, c = N, rings = 0) => {
    const rx = r * C * Math.SQRT2, ry = r * S * Math.SQRT2;
    const tq = p(cx, cy, z + h), bq = p(cx, cy, z);
    items.push(`<path d="M${f(tq[0] - rx)} ${f(tq[1])} L${f(bq[0] - rx)} ${f(bq[1])} A${f(rx)} ${f(ry)} 0 0 0 ${f(bq[0] + rx)} ${f(bq[1])} L${f(tq[0] + rx)} ${f(tq[1])} Z" fill="${c.right}"/>`);
    for (let i = 1; i <= rings; i++) { const yq = p(cx, cy, z + (h * i) / (rings + 1)); items.push(`<path d="M${f(yq[0] - rx)} ${f(yq[1])} A${f(rx)} ${f(ry)} 0 0 0 ${f(yq[0] + rx)} ${f(yq[1])}" fill="none"/>`); }
    items.push(`<ellipse cx="${f(tq[0])}" cy="${f(tq[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${c.top}"/>`);
    pts.push([tq[0] - rx, tq[1] - ry], [bq[0] + rx, bq[1] + ry]);
    return tq;
  };
  // a dashed path on the ground; cls lets base.css run the flow on it
  const path = (ws, stroke, z = 0, cls = 'flow-line') => items.push(`<path class="${cls}" d="${d(ws.map(([x, y, zz]) => p(x, y, zz ?? z)))}" fill="none" stroke="${stroke}" stroke-width="2.4" stroke-dasharray="5 6"/>`);
  const pulse = (x, y, z, col) => { const q = p(x, y, z); dot(q, 5.5, col); dot(q, 2.2, 'var(--illo-top)'); return q; };
  // a laptop: base, keyboard, dark screen on its far (y) edge with coloured rows
  const laptop = (x, y, z, w, dd) => {
    box(x, y, z, w, dd, 3, N);
    poly([p(x + 5, y + 8, z + 3), p(x + w - 5, y + 8, z + 3), p(x + w - 5, y + dd - 12, z + 3), p(x + 5, y + dd - 12, z + 3)], 'var(--illo-slab)');
    const H = dd * 0.92, tilt = 8, P = (u, v) => p(x + u, y - (tilt * v) / H, z + 3 + v);
    poly([P(0, 0), P(w, 0), P(w, H), P(0, H)], DK);
    const rows = [[0.12, 0.5, ACC], [0.12, 0.78, 'var(--code-dim)'], [0.12, 0.4, OK], [0.12, 0.66, 'var(--code-dim)'], [0.12, 0.3, DENY]];
    rows.forEach(([a, b, col], i) => { const v = H - 9 - i * ((H - 16) / rows.length); line(P(w * a, v), P(w * b, v), col, 2.2); });
    return P(w / 2, H / 2);
  };
  // a program on the computer: a small box with a glyph on its top
  const program = (x, y, kind, c = N) => {
    box(x, y, 0, 22, 22, 14, c);
    const T = (u, v) => p(x + u, y + v, 14);
    if (kind === 'term') { pl([T(6, 7), T(10, 11), T(6, 15)], 'var(--illo-ink)', 1.6); line(T(12, 16), T(17, 16), 'var(--illo-ink)', 1.6); }
    if (kind === 'pkg') { pl([T(5, 11), T(11, 5), T(17, 11), T(11, 17), T(5, 11)], 'var(--illo-ink)', 1.3); line(T(11, 5), T(11, 17), 'var(--illo-ink)', 1.1); }
    if (kind === 'agent') { dot(T(8, 11), 1.9, 'var(--illo-ink)'); dot(T(14, 11), 1.9, 'var(--illo-ink)'); pl([T(6, 15), T(11, 18), T(16, 15)], 'var(--illo-ink)', 1.3); }
    // a browser: a globe with its meridian and its equator, drawn upright on the box (never a slashed circle,
    // which reads as a ban sign)
    if (kind === 'web') { const ce = T(11, 11); items.push(`<circle cx="${f(ce[0])}" cy="${f(ce[1]-3)}" r="5.6" fill="none" stroke-width="1.3"/><ellipse cx="${f(ce[0])}" cy="${f(ce[1]-3)}" rx="2.4" ry="5.6" fill="none" stroke-width="1.1"/><path d="M${f(ce[0]-5.6)} ${f(ce[1]-3)} H${f(ce[0]+5.6)}" stroke-width="1.1"/>`); }
    return p(x + 11, y + 11, 14);
  };
  // the zoyya gate: two olive pillars, a lintel carrying the Z with its broken diagonal, a light curtain.
  // `zoyya = false` draws the gate of another firewall: neutral, with no mark of zoyya on it.
  const gate = (gx, y1, y2, pw = 14, h = 70, zoyya = true) => {
    if (!zoyya) {
      items.push('<g data-gate="neutral"></g>');
      box(gx, y1, 0, pw, pw, h, N);
      box(gx, y2, 0, pw, pw, h, N);
      box(gx - 2, y1 - 2, h, pw + 4, y2 - y1 + pw + 4, 10, N);
      return { top: p(gx + pw / 2, (y1 + y2 + pw) / 2, h + 10), mid: (yy) => p(gx + pw / 2, yy, 0) };
    }
    box(gx, y1, 0, pw, pw, h, Z);
    const xm = gx + pw / 2;
    poly([p(xm, y1 + pw, 0), p(xm, y2, 0), p(xm, y2, h - 2), p(xm, y1 + pw, h - 2)], 'var(--z-curtain)', ' stroke="var(--z-line)" stroke-opacity="0.45" stroke-dasharray="3 4"');
    box(gx, y2, 0, pw, pw, h, Z);
    box(gx - 2, y1 - 2, h, pw + 4, y2 - y1 + pw + 4, 16, Z);
    // the Z on the lintel's right face (plane x = gx + pw + 2): top bar, broken diagonal, bottom bar
    const xf = gx + pw + 2, ym = (y1 + y2 + pw) / 2, zb = h + 3;
    const Q = (dy, dz) => p(xf, ym + dy, zb + dz);
    const ink = 'var(--z-mark)';
    pl([Q(-9, 10), Q(9, 10)], ink, 2.4);
    pl([Q(9, 10), Q(2, 6)], ink, 2.4);
    pl([Q(-2, 4), Q(-9, 0)], ink, 2.4);
    pl([Q(-9, 0), Q(9, 0)], ink, 2.4);
    return { top: p(gx + pw / 2, ym, h + 16), mid: (yy) => p(xm, yy, 0) };
  };
  // a host outside: a tower with slots, or a globe on a plinth
  const tower = (x, y, h, c = N, led = OK) => {
    box(x, y, 0, 26, 26, h, c);
    for (let i = 1; i <= 3; i++) { const zz = (h * i) / 4; line(p(x + 26, y + 4, zz), p(x + 26, y + 22, zz)); dot(p(x + 26, y + 19, zz + 4), 1.7, i === 3 ? led : 'var(--illo-ink)'); }
    return p(x + 13, y + 13, h);
  };
  const globe = (x, y, r = 16, c = N) => {
    box(x - r, y - r, 0, r * 2, r * 2, 6, SL);
    const ce = p(x, y, 6 + r * 1.25);
    items.push(`<circle cx="${f(ce[0])}" cy="${f(ce[1])}" r="${f(r * 1.15)}" fill="${c.top}"/>`);
    items.push(`<ellipse cx="${f(ce[0])}" cy="${f(ce[1])}" rx="${f(r * 1.15)}" ry="${f(r * 0.45)}" fill="none" stroke-width="1.1"/>`);
    items.push(`<ellipse cx="${f(ce[0])}" cy="${f(ce[1])}" rx="${f(r * 0.5)}" ry="${f(r * 1.15)}" fill="none" stroke-width="1.1"/>`);
    pts.push([ce[0] - r * 1.2, ce[1] - r * 1.2], [ce[0] + r * 1.2, ce[1] + r * 1.2]);
    return [ce[0], ce[1] - r * 1.15];
  };
  // a decision held at the gate: a small amber diamond with a question tick
  const held = (x, y) => { box(x - 5, y - 5, 2, 10, 10, 10, { top: ASK, left: 'var(--ask-deep)', right: 'var(--ask-deep)' }); return p(x, y, 12); };
  // a stop at the gate: a red bar across the path
  const stop = (x, y) => { box(x - 3, y - 12, 0, 6, 24, 9, { top: DENY, left: 'var(--deny-deep)', right: 'var(--deny-deep)' }); return p(x, y, 9); };
  // one record of the log: a flat block with two text bars
  const record = (x, y, z = 0, w = 34, dd = 20, c = N) => {
    box(x, y, z, w, dd, 6, c);
    line(p(x + 4, y + 6, z + 6), p(x + w - 8, y + 6, z + 6), 'var(--illo-ink)', 1);
    line(p(x + 4, y + 12, z + 6), p(x + w - 14, y + 12, z + 6), 'var(--illo-ink)', 1);
    return p(x + w / 2, y + dd / 2, z + 6);
  };
  // a sheet of paper (rules.toml) lying on a slab, with rows
  const sheet = (x, y, z, w, dd, rows = 6, col = ACC) => {
    box(x, y, z, w, dd, 2, N);
    for (let i = 0; i < rows; i++) { const yy = y + 6 + i * ((dd - 10) / rows); line(p(x + 6, yy, z + 2), p(x + 6 + (i % 3 === 0 ? w * 0.3 : w * 0.62), yy, z + 2), i % 3 === 0 ? col : 'var(--illo-ink)', i % 3 === 0 ? 1.8 : 1); }
    return p(x + w / 2, y + dd / 2, z + 2);
  };
  const phone = (x, y, z = 0) => {
    box(x, y, z, 18, 32, 3, N);
    poly([p(x + 2, y + 3, z + 3), p(x + 16, y + 3, z + 3), p(x + 16, y + 29, z + 3), p(x + 2, y + 29, z + 3)], DK);
    line(p(x + 5, y + 8, z + 3), p(x + 12, y + 8, z + 3), ACC, 1.8);
    line(p(x + 5, y + 13, z + 3), p(x + 13, y + 13, z + 3), 'var(--code-dim)', 1.4);
    return p(x + 9, y + 16, z + 3);
  };
  const cloud = (x, y, z) => {
    const ce = p(x, y, z);
    items.push(`<path d="M${f(ce[0] - 26)} ${f(ce[1] + 10)} a12 12 0 0 1 4 -23 a16 16 0 0 1 30 -4 a12 12 0 0 1 18 14 a10 10 0 0 1 -2 13 Z" fill="var(--illo-top)"/>`);
    pts.push([ce[0] - 32, ce[1] - 30], [ce[0] + 32, ce[1] + 14]);
    return [ce[0], ce[1] - 22];
  };
  const fence = (x, y, w, dd, gapAt, gapW) => {
    // low walls round a square, with a gap on the +x wall from gapAt to gapAt+gapW (along y)
    box(x, y - 4, 0, w, 4, 12, Z); // far wall
    box(x - 4, y - 4, 0, 4, dd + 8, 12, Z); // left wall
    box(x + w, y - 4, 0, 4, gapAt - y + 4, 12, Z);
    box(x, y + dd, 0, w, 4, 12, Z); // near wall
    box(x + w, gapAt + gapW, 0, 4, y + dd + 4 - gapAt - gapW, 12, Z);
  };
  const anchor = (name, x, y, z) => { anchors[name] = p(x, y, z); };
  const anchorAt = (name, q) => { anchors[name] = q; };
  const out = (name, pad = 14) => {
    const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
    const minx = Math.min(...xs) - pad, maxx = Math.max(...xs) + pad, miny = Math.min(...ys) - pad, maxy = Math.max(...ys) + pad;
    const W = maxx - minx, H = maxy - miny;
    const svg = `<svg viewBox="${f(minx)} ${f(miny)} ${f(W)} ${f(H)}" width="100%" height="100%" fill="none" stroke="var(--illo-ink)" stroke-width="${SW}" stroke-linejoin="round" stroke-linecap="round" xmlns="http://www.w3.org/2000/svg">${items.join('')}</svg>`;
    const a = {};
    for (const [k, q] of Object.entries(anchors)) a[k] = { left: f(((q[0] - minx) / W) * 100), top: f(((q[1] - miny) / H) * 100) };
    SCENES[name] = { svg, ratio: f(W / H), anchors: a };
    console.log(name, 'ratio', f(W / H), 'bytes', svg.length);
  };
  return { p, poly, line, pl, dot, box, slab, cyl, path, pulse, laptop, program, gate, tower, globe, held, stop, record, sheet, phone, cloud, fence, anchor, anchorAt, out };
}

// 1. hero: the computer over its kernel layer, the gate, the hosts outside; three connections and their answers.
// Axes swapped and the computer at the high x: it stands front left, the hosts back right, the gate's Z reads
// the right way, and nothing hides the programs. Drawn from far to near.
{
  const s = scene({ swap: true });
  s.slab(166, -24, 184, 214, 10, KR, -34);   // the kernel layer under the computer: where the sensor sits
  s.slab(-4, -10, 124, 180, 10);             // outside
  s.path([[142, 37], [44, 37]], OK);
  s.pulse(92, 37, 0, OK);
  const h1 = s.globe(30, 37);
  s.tower(36, 74, 50, N, ASK);
  s.tower(36, 126, 36, N, DENY);
  s.record(66, 160, 0); s.record(66, 160, 6); s.record(66, 160, 12, 34, 20, Z);
  s.slab(186, -10, 150, 180, 10);            // the computer
  s.laptop(256, 60, 0, 62, 48);
  const a = s.program(208, 26, 'pkg');
  const b = s.program(208, 78, 'agent');
  const c = s.program(208, 130, 'term');
  s.path([[208, 37], [140, 37]], OK);
  s.path([[208, 89], [158, 89]], ASK);
  s.path([[208, 141], [160, 141]], DENY);
  const g = s.gate(142, 12, 148, 12, 58);
  const hq = s.held(162, 89);
  const st = s.stop(160, 141);
  s.anchor('laptop', 287, 60, 46); s.anchorAt('allow', h1); s.anchorAt('ask', hq); s.anchorAt('deny', st);
  s.anchor('kernel', 258, 190, -40); s.anchor('record', 83, 170, 18); s.anchorAt('gate', g.top);
  s.anchorAt('pkg', a); s.anchorAt('agent', b); s.anchorAt('term', c);
  s.out('hero');
}

// 2. sensor: programs on top, the kernel layer with a hook under each, connections leaving
{
  const s = scene();
  s.slab(0, 0, 150, 150, 10, KR, -40);
  s.slab(0, 0, 150, 150, 10, SL, 0);
  const progs = [[14, 14, 'web'], [62, 14, 'pkg'], [110, 14, 'agent'], [14, 62, 'term'], [62, 62, 'web'], [110, 62, 'term'], [14, 110, 'agent'], [62, 110, 'pkg'], [110, 110, 'web']];
  progs.forEach(([x, y, k]) => s.program(x, y, k));
  // hooks: olive cylinders on the kernel layer's front edge, one per column, with lines out to the right
  // the sensor only sees and logs: every line leaves in the one neutral colour and ends in the log,
  // one row for each connection
  [25, 73, 121].forEach((y) => {
    s.cyl(150, y, -46, 6, 8, Z);
    s.path([[156, y, -42], [200, y, -42], [200, 73, -42], [206, 73, -42]], ACC, -42);
  });
  s.record(206, 60, -50); s.record(206, 60, -44); s.record(206, 60, -38, 34, 20, Z);
  s.anchor('top', 75, 0, 20); s.anchor('kernel', 150, 73, -36); s.anchor('out', 223, 70, -32);
  s.out('sensor');
}

// 3. run: a command inside a fence; one gap toward the one host it may reach
{
  const s = scene();
  s.slab(-20, -20, 260, 190, 8);
  s.fence(0, 0, 110, 120, 40, 30);
  s.laptop(18, 40, 0, 60, 44);
  s.path([[80, 55], [180, 55]], OK);
  s.pulse(140, 55, 0, OK);
  const gh = s.tower(184, 42, 48, Z, OK);
  s.path([[80, 98], [108, 98]], DENY);
  s.dot(s.p(108, 98, 0), 4, DENY);
  s.path([[54, 18], [54, 2]], DENY);
  s.dot(s.p(54, 2, 0), 4, DENY);
  s.tower(186, 110, 34);
  s.globe(70, -48, 14);
  s.anchorAt('host', gh); s.anchor('fence', 55, 120, 14); s.anchor('cmd', 48, 40, 40);
  s.out('run');
}

// 4. record: the chain of records stepping up, linked, ending in the check
{
  const s = scene();
  s.slab(-10, -10, 230, 90, 8);
  for (let i = 0; i < 5; i++) {
    const x = i * 42, z = i * 6;
    s.box(x, 10, 0, 34, 30, z, N);
    s.record(x, 10, z, 34, 30, i === 4 ? Z : N);
    if (i) s.line(s.p(x - 8, 25, z + 2), s.p(x, 25, z + 2), 'var(--z-line)', 2.4);
  }
  s.sheet(20, 52, 0, 60, 24, 4);
  s.anchor('last', 185, 25, 34); s.anchor('first', 17, 25, 8); s.anchor('sheet', 50, 64, 4);
  s.out('record');
}

// 5. suite: the daemon at the centre, the command line, the apps, the cloud
{
  const s = scene();
  s.slab(0, 0, 220, 220, 10);
  s.path([[110, 110], [60, 60]], ACC);
  s.path([[110, 110], [170, 60]], ACC);
  s.path([[110, 110], [60, 170]], ACC);
  s.path([[110, 110], [170, 170]], ACC);
  const zd = s.cyl(110, 110, 0, 24, 22, Z, 1);
  s.laptop(28, 34, 0, 60, 44);
  const mac = s.box(150, 36, 0, 40, 30, 4, N);
  s.laptop(150, 36, 4, 40, 28);
  s.phone(42, 152, 0);
  s.phone(160, 160, 0);
  s.path([[110, 110], [196, 24]], ACC);
  const cl = s.cloud(214, 6, 34);
  s.anchorAt('daemon', zd); s.anchor('cli', 58, 34, 46); s.anchor('mac', 170, 36, 34); s.anchor('phone', 51, 168, 10); s.anchor('ipad', 169, 176, 10); s.anchorAt('cloud', cl);
  s.out('suite');
}

// 6. page pictures for the inner pages
{ // pricing: three plinths of rising height, the free one carries the laptop
  const s = scene();
  s.slab(-10, -10, 220, 90, 8);
  s.box(0, 10, 0, 56, 56, 10, Z); s.laptop(8, 26, 10, 40, 30);
  s.box(70, 10, 0, 56, 56, 22, N); s.box(78, 20, 22, 40, 30, 4, N); s.laptop(78, 20, 26, 40, 26);
  s.box(140, 10, 0, 56, 56, 34, N); s.cloud(168, 38, 52);
  s.anchor('free', 28, 38, 10); s.out('pricing');
}
{ // security: the gate with a closed curtain and a lock beside it
  const s = scene();
  s.slab(-10, -10, 200, 150, 8);
  s.path([[0, 60], [60, 60]], ACC);
  s.gate(60, 10, 96, 14, 64);
  s.stop(84, 60);
  s.record(120, 20, 0); s.record(120, 20, 6); s.record(120, 20, 12, 34, 20, Z);
  s.anchor('gate', 67, 60, 80); s.out('security');
}
{ // download: a package box over the laptop, the path into it
  const s = scene();
  s.slab(-10, -10, 180, 150, 8);
  s.laptop(20, 50, 0, 70, 52);
  s.box(110, 30, 40, 36, 36, 30, Z);
  s.pl([s.p(128, 30, 70), s.p(128, 48, 70), s.p(128, 66, 70)], 'var(--z-mark)', 1.4);
  s.path([[128, 48, 38], [128, 48, 8], [90, 80, 8]], ACC, 8);
  s.anchor('pkg', 128, 48, 72); s.out('download');
}
{ // docs: sheets stacked beside a terminal
  const s = scene();
  s.slab(-10, -10, 190, 140, 8);
  s.sheet(10, 20, 0, 70, 90, 8); s.sheet(14, 24, 4, 70, 90, 8); s.sheet(18, 28, 8, 70, 90, 8, 'var(--ok)');
  s.laptop(100, 40, 0, 60, 46);
  s.anchor('sheets', 50, 70, 12); s.out('docs');
}
{ // compare: three firewalls, each with its gate (the other two neutral, only zoyya's with the Z); the zoyya
  // island adds what is its own: the rule file, the command line and an AI agent beside it
  const s = scene();
  s.slab(0, 0, 70, 70, 8); s.slab(90, 0, 70, 70, 8); s.slab(180, 0, 84, 70, 8, Z);
  s.laptop(6, 24, 0, 38, 30); s.gate(52, 6, 50, 8, 34, false);
  s.laptop(96, 24, 0, 38, 30); s.gate(142, 6, 50, 8, 34, false);
  s.sheet(186, 4, 0, 26, 24, 4); s.program(186, 40, 'term'); s.program(214, 40, 'agent', Z);
  s.gate(244, 6, 50, 8, 34);
  s.anchor('zoyya', 225, 35, 50); s.out('compare');
}

const body = Object.entries(SCENES)
  .map(([name, v]) => `  ${name}: { ratio: ${v.ratio}, anchors: ${JSON.stringify(v.anchors)}, svg: ${JSON.stringify(v.svg)} },`)
  .join('\n');
writeFileSync(
  new URL('../components/site/art-data.ts', import.meta.url),
  `// Generated by tools/art.mjs. Do not edit: change the script and run it again.\n` +
    `export type Scene = { ratio: number; anchors: Record<string, { left: number; top: number }>; svg: string }\n\n` +
    `export const ART = {\n${body}\n} satisfies Record<string, Scene>\n\nexport type ArtName = keyof typeof ART\n`,
);
