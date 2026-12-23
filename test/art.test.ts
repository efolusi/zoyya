import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { ART, type ArtName } from "../components/site/art-data"

// Seen on the sister product's site: links in an isometric picture that did not meet their parts. How a link is
// drawn (tools/art.mjs):
//   1. it lies on the ground and runs from the centre of one part's footprint to the centre of the other's,
//      along the two ground axes (30 degrees either way on screen), with one bend at most;
//   2. it is painted before every part, so every part hides it;
//   3. it crosses no third part (the opening of a gate, between its pillars and under its lintel, is a way
//      through; its see-through curtain carries data-pass);
//   4. at least four dashes of it show between its two parts;
//   5. a label stands clear on an upright leader from the middle of its part's top.
// These tests hold what can be measured; a look at every picture at 2x, light and dark, decides. They read the
// SVG (a part is a <g data-part>, the ground a <g data-ground>, a link a path with data-link="from to", a leader
// a path with data-leader) and what the generator drew in 3-D (test/art-scenes.json). The angle test is taken
// from the cops site (test/art.test.ts).

type Pt = [number, number]
type Shape = { pts: Pt[]; filled: boolean; part?: string; pass: boolean; lintel?: boolean; order: number }
type Link = { pts: Pt[]; order: number; tag: string; from: string; to: string }
type P3 = [number, number, number]
type Solid = { part: string; x: number; y: number; z: number; w: number; d: number; h: number }
type Opening = { part: string; x1: number; x2: number; y1: number; y2: number; z1: number; z2: number }
type RecLink = { from: string; to: string; pts: P3[] }
type Recorded = { swap: boolean; solids: Solid[]; links: RecLink[]; leaders: { label: string; part: string; pts: P3[] }[]; openings: Opening[]; ground: string[] }

const EPS = 1.0 // coordinates are kept to 0.1; a stroke is 1.2 to 2.4 wide
const PERIOD = 11 // the dash and the gap of a link: stroke-dasharray="5 6"
const RECORDED = JSON.parse(readFileSync(new URL("./art-scenes.json", import.meta.url), "utf8")) as Record<string, Recorded>

const num = (tag: string, name: string) => Number(new RegExp(`\\b${name}="([-\\d.]+)"`).exec(tag)?.[1] ?? NaN)
const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1]

/** The points of a path's outline: lines as they are, arcs sampled (a cylinder's side, the cloud). */
function outline(d: string): { pts: Pt[]; curved: boolean } {
  const pts: Pt[] = []
  let cur: Pt = [0, 0]
  let start: Pt = [0, 0]
  let curved = false
  const toks = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) ?? []
  let i = 0
  let cmd = ""
  const n = () => Number(toks[i++])
  while (i < toks.length) {
    if (/[a-zA-Z]/.test(toks[i])) cmd = toks[i++]
    const rel = cmd === cmd.toLowerCase()
    const C = cmd.toUpperCase()
    if (C === "Z") {
      pts.push(start)
      cur = start
      continue
    }
    if (C === "M" || C === "L") {
      const x = n(), y = n()
      cur = rel ? [cur[0] + x, cur[1] + y] : [x, y]
      if (C === "M") start = cur
      pts.push(cur)
      if (C === "M") cmd = rel ? "l" : "L"
    } else if (C === "H") {
      const x = n()
      cur = [rel ? cur[0] + x : x, cur[1]]
      pts.push(cur)
    } else if (C === "V") {
      const y = n()
      cur = [cur[0], rel ? cur[1] + y : y]
      pts.push(cur)
    } else if (C === "A") {
      curved = true
      const rx0 = n(), ry0 = n(), rot = n(), large = n(), sweep = n()
      const x = n(), y = n()
      const end: Pt = rel ? [cur[0] + x, cur[1] + y] : [x, y]
      pts.push(...arc(cur, end, rx0, ry0, rot, large, sweep))
      cur = end
    } else throw new Error(`path command ${cmd} is not read`)
  }
  return { pts, curved }
}

/** An SVG arc, sampled in 24 steps (the endpoint form turned into the centre form, SVG 1.1 appendix F.6). */
function arc(p0: Pt, p1: Pt, rx: number, ry: number, rotDeg: number, large: number, sweep: number): Pt[] {
  const phi = (rotDeg * Math.PI) / 180
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)]
  const dx = (p0[0] - p1[0]) / 2, dy = (p0[1] - p1[1]) / 2
  const x1 = cos * dx + sin * dy, y1 = -sin * dx + cos * dy
  const lam = (x1 * x1) / (rx * rx) + (y1 * y1) / (ry * ry)
  if (lam > 1) [rx, ry] = [rx * Math.sqrt(lam), ry * Math.sqrt(lam)]
  const num_ = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1
  const den = rx * rx * y1 * y1 + ry * ry * x1 * x1
  const k = (large === sweep ? -1 : 1) * Math.sqrt(Math.max(0, num_ / den))
  const cx1 = (k * rx * y1) / ry, cy1 = (-k * ry * x1) / rx
  const cx = cos * cx1 - sin * cy1 + (p0[0] + p1[0]) / 2, cy = sin * cx1 + cos * cy1 + (p0[1] + p1[1]) / 2
  const ang = (ux: number, uy: number, vx: number, vy: number) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy)
  const t0 = ang(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry)
  let dt = ang((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry)
  if (!sweep && dt > 0) dt -= 2 * Math.PI
  if (sweep && dt < 0) dt += 2 * Math.PI
  const out: Pt[] = []
  for (let s = 1; s <= 24; s++) {
    const t = t0 + (dt * s) / 24
    out.push([cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin, cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos])
  }
  return out
}

const ring = (cx: number, cy: number, rx: number, ry: number): Pt[] => Array.from({ length: 49 }, (_, i) => [cx + rx * Math.cos((i * Math.PI) / 24), cy + ry * Math.sin((i * Math.PI) / 24)])

/** Every shape, link and leader of a picture, in the order it is painted, with the part each shape belongs to. */
function read(svg: string) {
  const shapes: Shape[] = []
  const links: Link[] = []
  const leaders: Link[] = []
  const stack: { part?: string; pass: boolean; glyph?: boolean; lintel?: boolean }[] = []
  let order = 0
  for (const [tag] of svg.matchAll(/<\/?[a-z]+\b[^>]*>/g)) {
    order++
    if (tag.startsWith("</g")) {
      stack.pop()
      continue
    }
    if (tag.startsWith("<g")) {
      // a glyph lies flat on a top face, laid there by a matrix this reader does not apply: it is skipped
      if (tag.includes("data-glyph") || stack.at(-1)?.glyph) {
        stack.push({ ...(stack.at(-1) ?? { pass: false }), glyph: true })
        continue
      }
      if (tag.includes("data-lintel")) {
        stack.push({ ...(stack.at(-1) ?? { pass: false }), lintel: true })
        continue
      }
      const own = attr(tag, "data-part")
      stack.push(own !== undefined ? { part: own, pass: tag.includes("data-pass") } : tag.includes("data-ground") ? { pass: false } : (stack.at(-1) ?? { pass: false }))
      if (tag.endsWith("/>")) stack.pop()
      continue
    }
    if (stack.at(-1)?.glyph) continue
    const { part, pass, lintel } = stack.at(-1) ?? { pass: false }
    const fill = attr(tag, "fill")
    const filled = fill !== undefined && fill !== "none"
    if (tag.startsWith("<path")) {
      const { pts } = outline(attr(tag, "d") ?? "")
      const link = attr(tag, "data-link")
      if (link !== undefined) {
        const [from, to] = link.split(" ")
        links.push({ pts, order, tag: tag.slice(0, 120), from, to })
      } else if (tag.includes("data-leader")) leaders.push({ pts, order, tag: tag.slice(0, 120), from: "", to: "" })
      else shapes.push({ pts, filled, part, pass: pass || tag.includes("data-pass"), lintel, order })
    } else if ((tag.startsWith("<circle") || tag.startsWith("<ellipse")) && !tag.includes("data-cap")) {
      // a pulse travels with its link (data-cap): it is not a part
      const cx = num(tag, "cx"), cy = num(tag, "cy")
      const rx = tag.startsWith("<circle") ? num(tag, "r") : num(tag, "rx")
      const ry = tag.startsWith("<circle") ? num(tag, "r") : num(tag, "ry")
      shapes.push({ pts: ring(cx, cy, rx, ry), filled, part, pass, order })
    }
  }
  return { shapes, links, leaders }
}

const dist = (p: Pt, a: Pt, b: Pt) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy
  const t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}
const edgeDist = (p: Pt, poly: Pt[]) => Math.min(...poly.slice(1).map((q, i) => dist(p, poly[i], q)))
const inside = (p: Pt, poly: Pt[]) => {
  let c = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j]
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) c = !c
  }
  return c
}
/** On the shape: on its outline, or inside it. */
const on = (p: Pt, s: Shape) => edgeDist(p, s.pts) <= EPS || inside(p, s.pts)

const NAMES = Object.keys(ART) as ArtName[]
const PICTURES = NAMES.map((name) => ({ name, ...read(ART[name].svg), rec: RECORDED[name] }))
const deg = (a: Pt, b: Pt) => (Math.atan2(Math.abs(b[1] - a[1]), Math.abs(b[0] - a[0])) * 180) / Math.PI

/** The footprint of a part: the box round all its solids. */
function footprint(rec: Recorded, part: string) {
  const ss = rec.solids.filter((s) => s.part === part)
  if (!ss.length) throw new Error(`no part ${part}`)
  const x1 = Math.min(...ss.map((s) => s.x)), x2 = Math.max(...ss.map((s) => s.x + s.w))
  const y1 = Math.min(...ss.map((s) => s.y)), y2 = Math.max(...ss.map((s) => s.y + s.d))
  const z1 = Math.min(...ss.map((s) => s.z)), z2 = Math.max(...ss.map((s) => s.z + s.h))
  return { x1, x2, y1, y2, z1, z2, xm: (x1 + x2) / 2, ym: (y1 + y2) / 2 }
}
const near = (a: number, b: number) => Math.abs(a - b) <= EPS

/** The point at a length along a path (on screen or in 3-D: in this projection a step along a ground axis is as
 *  long on screen as in the drawing, so one length finds the same place on both). */
function along<T extends number[]>(pts: T[], t: number): T {
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (t <= len || i === pts.length - 1) return a.map((v, k) => v + ((b[k] - v) * Math.min(t, len)) / (len || 1)) as T
    t -= len
  }
  return pts[0]
}

/** The stretches of a link the eye sees: the samples no shape painted after it covers (the gate's see-through
 *  curtain does not cover), and the third parts that cover some of it. A link that runs through the opening of a
 *  gate may show under its lintel, which stands over the opening; the pillars still count. */
function seen(link: Link, shapes: Shape[], rec?: Recorded, recLink?: RecLink) {
  const runs: number[] = []
  const crossed = new Set<string>()
  let run = 0
  // whether the link's 3-D path runs through the opening of a part
  const passes = (part: string) =>
    !!recLink &&
    !!rec?.openings.some((o) => {
      if (o.part !== part) return false
      const len = recLink.pts.slice(1).reduce((n, b, i) => n + Math.hypot(b[0] - recLink.pts[i][0], b[1] - recLink.pts[i][1]), 0)
      for (let t = 0; t <= len; t += 0.5) {
        const [x, y] = along(recLink.pts, t)
        if (x >= o.x1 && x <= o.x2 && y >= o.y1 && y <= o.y2) return true
      }
      return false
    })
  for (let i = 1; i < link.pts.length; i++) {
    const [a, b] = [link.pts[i - 1], link.pts[i]]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let s = 0; s < len; s += 0.5) {
      const q: Pt = [a[0] + ((b[0] - a[0]) * s) / len, a[1] + ((b[1] - a[1]) * s) / len]
      const over = shapes.filter((sh) => sh.filled && !sh.pass && sh.order > link.order && inside(q, sh.pts))
      for (const sh of over) if (sh.part && sh.part !== link.from && sh.part !== link.to && !(sh.lintel && passes(sh.part))) crossed.add(sh.part)
      if (over.length) {
        if (run) runs.push(run)
        run = 0
      } else run += 0.5
    }
  }
  if (run) runs.push(run)
  return { longest: Math.max(0, ...runs), crossed: [...crossed] }
}

/** The third parts a link runs through in 3-D: every solid but those of its own two parts (a gate's opening is
 *  no solid, so a link through it touches neither pillar nor lintel). */
function through(rec: Recorded, l: RecLink): string[] {
  const out = new Set<string>()
  const others = rec.solids.filter((s) => s.part !== l.from && s.part !== l.to)
  for (let i = 1; i < l.pts.length; i++) {
    const [a, b] = [l.pts[i - 1], l.pts[i]]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    for (let t = 0; t <= len; t += 0.5) {
      const [x, y, z] = [0, 1, 2].map((k) => a[k] + ((b[k] - a[k]) * t) / len)
      for (const s of others) if (x > s.x + EPS && x < s.x + s.w - EPS && y > s.y + EPS && y < s.y + s.d - EPS && z >= s.z - EPS && z < s.z + s.h) out.add(s.part)
    }
  }
  return [...out]
}

describe("the links of the pictures", () => {
  it("are caught running through a gate's pillar (a link moved there on purpose)", () => {
    const rec = RECORDED.security
    const l = rec.links[0]
    const pillar = rec.solids.find((s) => s.part === "gate")!
    // the terminal's line, its last leg moved to run along the near pillar instead of the opening
    const y = pillar.y + pillar.d / 2
    const probe = { ...l, pts: [l.pts[0], [l.pts[0][0], y, 0], [pillar.x - 6, y, 0]] as P3[] }
    expect(through(rec, l)).toEqual([])
    expect(through(rec, probe)).toContain("gate")
  })

  it("are found: the reader sees the links, the parts and what was drawn in 3-D", () => {
    expect(PICTURES.reduce((n, p) => n + p.links.length, 0)).toBeGreaterThan(15)
    for (const p of PICTURES) {
      expect(p.rec, `${p.name}: not in art-scenes.json`).toBeDefined()
      expect(p.links.length, `${p.name}: the SVG and art-scenes.json differ`).toBe(p.rec.links.length)
    }
  })

  for (const { name, shapes, links, rec } of PICTURES)
    if (links.length)
      describe(`in the ${name} picture`, () => {
        it("run along the ground axes, with one bend at most", () => {
          for (const { pts, tag } of links) {
            expect(pts.length, `${name}: ${pts.length - 2} bends (${tag})`).toBeLessThanOrEqual(3)
            for (let i = 1; i < pts.length; i++)
              expect(Math.abs(deg(pts[i - 1], pts[i]) - 30), `${name}: ${pts[i - 1]} to ${pts[i]} runs at ${deg(pts[i - 1], pts[i]).toFixed(1)} degrees (${tag})`).toBeLessThan(1.5)
            if (pts.length === 3) {
              const turn = (a: Pt, b: Pt) => Math.sign(b[0] - a[0]) * Math.sign(b[1] - a[1])
              expect(turn(pts[0], pts[1]) === turn(pts[1], pts[2]), `${name}: the bend at ${pts[1]} turns onto the same axis (${tag})`).toBe(false)
            }
          }
          // a bend is a turn the eye sees: a leg of a few units is a jog, not a bend
          for (const l of rec.links)
            for (let i = 1; i < l.pts.length; i++) {
              const leg = Math.hypot(l.pts[i][0] - l.pts[i - 1][0], l.pts[i][1] - l.pts[i - 1][1])
              expect(leg, `${name}: ${l.from} to ${l.to} has a leg of ${leg.toFixed(1)} units`).toBeGreaterThanOrEqual(8)
            }
        })

        it("are painted before every part, so every part hides them", () => {
          const first = Math.min(...shapes.filter((s) => s.part).map((s) => s.order))
          for (const l of links) expect(l.order, `${name}: ${l.from} to ${l.to} is painted after a part`).toBeLessThan(first)
        })

        it("lie on the ground and run from the centre of one part's footprint to the centre of the other's", () => {
          for (const l of rec.links) {
            const [a, b] = [footprint(rec, l.from), footprint(rec, l.to)]
            const [s, e] = [l.pts[0], l.pts.at(-1)!]
            expect(near(s[0], a.xm) && near(s[1], a.ym), `${name}: starts at ${s}, not at the centre of ${l.from} (${a.xm}, ${a.ym})`).toBe(true)
            expect(near(e[0], b.xm) && near(e[1], b.ym), `${name}: ends at ${e}, not at the centre of ${l.to} (${b.xm}, ${b.ym})`).toBe(true)
            const z = Math.min(a.z1, b.z1)
            for (const q of l.pts) expect(near(q[2], z), `${name}: ${l.from} to ${l.to} is off the ground at ${q}`).toBe(true)
          }
        })

        it("cross no third part, in 3-D and on screen", () => {
          const bad: string[] = []
          for (const l of rec.links) for (const part of through(rec, l)) bad.push(`${l.from} to ${l.to} runs through ${part}`)
          links.forEach((l, i) => {
            for (const part of seen(l, shapes, rec, rec.links[i]).crossed) bad.push(`${l.from} to ${l.to} passes under ${part} on screen`)
          })
          expect(bad, `${name}: ${bad.join("; ")}`).toEqual([])
        })

        it("show at least four dashes between their two parts", () => {
          for (const l of links) {
            const { longest } = seen(l, shapes)
            expect(longest, `${name}: ${l.from} to ${l.to} shows ${longest.toFixed(1)} units, ${(longest / PERIOD).toFixed(1)} dashes`).toBeGreaterThanOrEqual(4 * PERIOD)
          }
        })
      })
})

describe("the leaders of the labels", () => {
  for (const { name, shapes, leaders, rec } of PICTURES)
    if (leaders.length)
      it(`stand upright on the middle of their part's top in the ${name} picture`, () => {
        for (const { pts, tag } of leaders) {
          expect(pts.length, tag).toBe(2)
          expect(Math.abs(deg(pts[0], pts[1]) - 90), `${name}: a leader at ${deg(pts[0], pts[1]).toFixed(1)} degrees (${tag})`).toBeLessThan(0.5)
          expect(shapes.some((s) => s.filled && on(pts[0], s)), `${name}: the leader at ${pts[0]} stands on nothing`).toBe(true)
        }
        for (const l of rec.leaders) {
          const f = footprint(rec, l.part)
          const [x, y, z] = l.pts[0]
          const top = near(x, f.xm) && near(y, f.ym) && near(z, f.z2)
          // a layer drawn as ground, whose top lies under another part (the hero's kernel), is named from the
          // middle of its front
          const front = rec.ground.includes(l.part) && near(x, f.xm) && near(y, f.y2) && near(z, (f.z1 + f.z2) / 2)
          expect(top || front, `${name}: the leader of ${l.label} stands at ${l.pts[0]}, not at the middle of ${l.part}'s top`).toBe(true)
        }
      })
})
