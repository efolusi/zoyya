import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { LANGS, pathOf } from "../../lib/site/i18n"
import { Chrome, type Tab } from "./chrome"

// The header standard of 2026-12-26 (Meridian note "One header for every product site"): the theme control and
// the phone menu, at 1440 and 390, English and Indonesian, light and dark.

const SITE = process.env.SITE_URL
if (!SITE) throw new Error("SITE_URL is not set: start the built site (next start) and point SITE_URL at it")

const THEMES = ["light", "dark"] as const

let chrome: Chrome
beforeAll(async () => {
  chrome = await Chrome.start()
})
afterAll(async () => {
  await chrome?.stop()
})

const centre = (tab: Tab, selector: string) =>
  tab.ev<{ x: number; y: number } | null>(`(() => {
    const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.getClientRects().length)
    if (!el) return null
    const r = el.getBoundingClientRect()
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 }
  })()`)

async function click(tab: Tab, selector: string) {
  const at = await centre(tab, selector)
  if (!at) throw new Error(`nothing visible matches ${selector}`)
  for (const type of ["mousePressed", "mouseReleased"]) await tab.send("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 })
}

// A key as a person presses it: keyDown with its text, then keyUp.
const KEYS = { Enter: { code: "Enter", vk: 13, text: "\r" }, Tab: { code: "Tab", vk: 9, text: "" }, Escape: { code: "Escape", vk: 27, text: "" } }
async function press(tab: Tab, key: keyof typeof KEYS) {
  const k = KEYS[key]
  await tab.send("Input.dispatchKeyEvent", { type: "keyDown", key, code: k.code, windowsVirtualKeyCode: k.vk, ...(k.text ? { text: k.text } : {}) })
  await tab.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: k.code, windowsVirtualKeyCode: k.vk })
}

const menuState = (tab: Tab) =>
  tab.ev<{ expanded: string | null; hidden: boolean; onButton: boolean }>(`(() => {
    const b = document.getElementById("menu")
    return { expanded: b.getAttribute("aria-expanded"), hidden: document.getElementById("mnav").hidden, onButton: document.activeElement === b }
  })()`)

const toLightName = (lang: "en" | "id") => (lang === "en" ? "Switch to light theme" : "Ganti ke tema terang")
const toDarkName = (lang: "en" | "id") => (lang === "en" ? "Switch to dark theme" : "Ganti ke tema gelap")

// The theme button holds both pairs of icon and name, and site.css shows the one for data-theme: its name is the
// text of the shown pair (two shown would read "a | b"), its tooltip the ::after content.
const THEME_NAME = `((b) => [...b.querySelectorAll(".sr-only")].filter((s) => s.parentElement.getClientRects().length).map((s) => s.textContent).join(" | "))`

// The theme button is right from the first frame (the first-frame tests below), so this waits for hydration itself:
// React has put its fiber on every theme button, and every one on screen names the switch away from the tab's theme
// (the one in the closed phone menu has no box, so no shown pair).
async function hydratedTheme(tab: Tab, lang: "en" | "id", theme: "light" | "dark") {
  const want = theme === "dark" ? toLightName(lang) : toDarkName(lang)
  const seen = await tab.ev<string>(`new Promise((done) => {
    const t = Date.now()
    const buttons = () => [...document.querySelectorAll(".theme-btn")]
    const hydrated = (b) => Object.keys(b).some((k) => k.startsWith("__reactFiber"))
    ;(function wait() {
      const b = buttons()
      if (b.length && b.every((x) => hydrated(x) && (!x.getClientRects().length || ${THEME_NAME}(x) === ${JSON.stringify(want)}))) done("")
      else if (Date.now() - t > 5000) done(b.map((x) => (hydrated(x) ? "" : "not hydrated, ") + ${THEME_NAME}(x)).join(" | ") || "no theme button")
      else setTimeout(wait, 20)
    })()
  })`)
  if (seen) throw new Error(`${theme} ${lang}: after 5 s the theme button is ${seen}, not hydrated and named ${want}`)
}

const settle = (tab: Tab) => tab.ev("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))")

// The theme button that is on screen: its icon and its name.
const THEME = `(() => {
  const b = [...document.querySelectorAll(".theme-btn")].find((e) => e.getClientRects().length)
  if (!b) return null
  return { name: ${THEME_NAME}(b), tip: getComputedStyle(b, "::after").content.replace(/"/g, ""), icon: [...b.querySelectorAll("svg")].find((s) => s.getClientRects().length)?.outerHTML ?? "" }
})()`

describe("header: current page in the nav", () => {
  it("carries aria-current and a light rounded ground, no underline or bar", async () => {
    const bad: string[] = []
    for (const lang of LANGS)
      for (const page of ["home", "pricing", "compare", "docs"] as const)
        for (const theme of THEMES) {
          const path = pathOf(lang, page)
          const tab = await chrome.open(SITE + path, { width: 1440, theme })
          try {
            await hydratedTheme(tab, lang, theme)
            const r = await tab.ev<{ n: number; bg: string; bar: string; shadow: string; deco: string; border: string; radius: string; color: string; primary: string } | null>(`(() => {
              const cur = document.querySelectorAll(".nav-links a[aria-current=page]")
              const a = cur[0]
              if (!a) return null
              const probe = (v) => { const d = document.createElement("i"); d.style.color = v; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c }
              const cs = getComputedStyle(a)
              return { n: cur.length, bg: cs.backgroundColor, bar: getComputedStyle(document.querySelector(".site-header")).backgroundColor, shadow: cs.boxShadow,
                deco: cs.textDecorationLine, border: cs.borderBottomWidth, radius: cs.borderTopLeftRadius, color: cs.color,
                primary: probe(getComputedStyle(document.documentElement).getPropertyValue("--text-primary")) }
            })()`)
            const at = `${path} ${theme}`
            if (!r) {
              bad.push(`${at}: no nav link with aria-current="page"`)
              continue
            }
            if (r.n !== 1) bad.push(`${at}: ${r.n} current links`)
            if (r.bg === r.bar || r.bg === "rgba(0, 0, 0, 0)") bad.push(`${at}: no ground (${r.bg} on ${r.bar})`)
            if (r.shadow !== "none") bad.push(`${at}: a bar drawn as box-shadow ${r.shadow}`)
            if (r.deco !== "none") bad.push(`${at}: text-decoration ${r.deco}`)
            if (parseFloat(r.border) !== 0) bad.push(`${at}: border-bottom ${r.border}`)
            if (parseFloat(r.radius) < 4) bad.push(`${at}: corner ${r.radius}`)
            if (r.color !== r.primary) bad.push(`${at}: text ${r.color}, not --text-primary ${r.primary}`)
          } finally {
            await tab.close()
          }
        }
    expect(bad).toEqual([])
  })
})

describe("header: theme control", () => {
  it("shows the theme a click switches to, and icon and name swap after a click", async () => {
    const bad: string[] = []
    for (const lang of LANGS)
      for (const theme of THEMES) {
        const path = pathOf(lang, "home")
        const tab = await chrome.open(SITE + path, { width: 1440, theme })
        try {
          await hydratedTheme(tab, lang, theme)
          type T = { name: string; tip: string; icon: string } | null
          const before = await tab.ev<T>(THEME)
          if (!before) {
            bad.push(`${path} ${theme}: no theme button`)
            continue
          }
          const toDark = lang === "en" ? "Switch to dark theme" : "Ganti ke tema gelap"
          const toLight = lang === "en" ? "Switch to light theme" : "Ganti ke tema terang"
          const want = theme === "dark" ? toLight : toDark
          if (before.name !== want || before.tip !== want) bad.push(`${path} ${theme}: name "${before.name}", tip "${before.tip}", want "${want}"`)
          await click(tab, ".theme-btn")
          await settle(tab)
          const after = await tab.ev<T>(THEME)
          if (!after || after.name === before.name || after.icon === before.icon) bad.push(`${path} ${theme}: icon or name did not swap after a click`)
          else if (after.name !== (theme === "dark" ? toDark : toLight)) bad.push(`${path} ${theme}: after a click the name is "${after.name}"`)
        } finally {
          await tab.close()
        }
      }
    expect(bad).toEqual([])
  })
})

// What a screen reader gets from each theme button in the accessibility tree (buttons out of the tree, such as the
// one in the closed phone menu, left out), and the icon on screen: sun or moon by its glyph.
async function firstFrame(tab: Tab) {
  await tab.send("DOM.enable")
  await tab.send("Accessibility.enable")
  const { root } = await tab.send<{ root: { nodeId: number } }>("DOM.getDocument", { depth: 0 })
  const { nodeIds } = await tab.send<{ nodeIds: number[] }>("DOM.querySelectorAll", { nodeId: root.nodeId, selector: ".theme-btn" })
  const names: string[] = []
  for (const nodeId of nodeIds) {
    const { nodes } = await tab.send<{ nodes: { ignored: boolean; name?: { value: string } }[] }>("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false })
    if (nodes[0] && !nodes[0].ignored) names.push(nodes[0].name?.value ?? "")
  }
  const shown = await tab.ev<{ icons: string[]; hydrated: boolean }>(`(() => {
    const b = [...document.querySelectorAll(".theme-btn")].find((e) => e.getClientRects().length)
    const icons = b ? [...b.querySelectorAll("svg")].filter((s) => s.getClientRects().length).map((s) => s.closest(".theme-to-light") ? "sun" : "moon") : []
    return { icons, hydrated: !!b && Object.keys(b).some((k) => k.startsWith("__reactFiber")) }
  })()`)
  return { names, ...shown }
}

describe("header: theme control in the first frame", () => {
  // The head script sets data-theme before the first paint; with script off the device's theme decides in CSS.
  // Either way the button must already show the pair for the page's theme: no state that starts light.
  const MODES = [
    { mode: "script off", view: { script: false } },
    { mode: "before hydration", view: { block: ["*/_next/static/chunks/*.js"] } },
  ] as const
  for (const { mode, view } of MODES)
    it(`${mode}: the icon and the one accessible name fit the page's theme, light and dark, EN and ID`, async () => {
      const bad: string[] = []
      for (const lang of LANGS)
        for (const theme of THEMES) {
          const path = pathOf(lang, "home")
          const tab = await chrome.open(SITE + path, { width: 1440, theme, ...view })
          try {
            const got = await firstFrame(tab)
            const at = `${path} ${theme} ${mode}`
            const want = theme === "dark" ? { icon: "sun", name: toLightName(lang) } : { icon: "moon", name: toDarkName(lang) }
            if (got.hydrated) bad.push(`${at}: the page hydrated, so this is not the first frame`)
            if (got.icons.join(",") !== want.icon) bad.push(`${at}: icons shown ${got.icons.join(",") || "none"}, want ${want.icon}`)
            if (got.names.length !== 1 || got.names[0] !== want.name) bad.push(`${at}: names ${JSON.stringify(got.names)}, want ["${want.name}"]`)
          } finally {
            await tab.close()
          }
        }
      expect(bad).toEqual([])
    })
})

type Menu = { focused: string; ring: boolean; first: string; barTop: number; buttonOnTop: boolean; below: number; overflows: boolean; expanded: string | null }

// The state of the open phone menu: focus and ring, the bar, and the room under the panel's last row (the
// stated 16 px padding: the panel ends there, with no empty space and no scrolling).
const MENU = `(() => {
  const panel = document.getElementById("mnav")
  const button = document.getElementById("menu")
  const bar = document.querySelector(".site-header .bar")
  const first = panel.querySelector("a[href]")
  const a = document.activeElement
  const b = button.getBoundingClientRect()
  const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
  const rows = panel.firstElementChild.children
  const last = rows[rows.length - 1].getBoundingClientRect()
  const below = panel.getBoundingClientRect().bottom - parseFloat(getComputedStyle(panel).borderBottomWidth) - last.bottom
  return {
    focused: a === first ? "first link" : a ? a.tagName + "." + a.className : "none",
    ring: a ? a.matches(":focus-visible") : false,
    first: first?.textContent ?? "",
    barTop: bar.getBoundingClientRect().top,
    buttonOnTop: !!hit && button.contains(hit),
    below,
    overflows: panel.scrollHeight > panel.clientHeight + 1,
    expanded: button.getAttribute("aria-expanded"),
  }
})()`

describe("header: phone menu", () => {
  it("on open focuses the first link (ring only by keyboard), is as tall as its content, keeps the bar on top when the page scrolls", async () => {
    const bad: string[] = []
    for (const lang of LANGS)
      for (const theme of THEMES)
        for (const by of ["keyboard", "pointer"] as const) {
          const path = pathOf(lang, "home")
          const tab = await chrome.open(SITE + path, { width: 390, theme })
          try {
            await hydratedTheme(tab, lang, theme)
            const at = `${path} ${theme} ${by}`
            if (by === "keyboard") {
              // Tab from the top of the page to the menu button; the menu stays closed on the way
              let st = await menuState(tab)
              for (let i = 0; i < 12 && !st.onButton; i++) {
                await press(tab, "Tab")
                st = await menuState(tab)
                if (st.expanded !== "false" || !st.hidden) bad.push(`${at}: the menu is open after Tab ${i + 1}`)
              }
              if (!st.onButton) bad.push(`${at}: Tab never reached the menu button`)
              await press(tab, "Enter")
            } else {
              await click(tab, "#menu")
            }
            await settle(tab)
            const m = await tab.ev<Menu>(MENU)
            if (m.expanded !== "true") bad.push(`${at}: the menu did not open`)
            if (m.focused !== "first link") bad.push(`${at}: focus is on ${m.focused}, not the first link`)
            if (by === "keyboard" && !m.ring) bad.push(`${at}: no ring on the first link`)
            if (by === "pointer" && m.ring) bad.push(`${at}: a ring after a pointer open`)
            if (Math.abs(m.below - 16) > 1) bad.push(`${at}: ${m.below.toFixed(1)}px under the last row, not 16`)
            if (m.overflows) bad.push(`${at}: the panel scrolls at 390 x 844`)
            // the page scrolls while the menu is open: the bar with the close button stays at the top
            await tab.ev("window.scrollTo(0, 1200)")
            await settle(tab)
            const s = await tab.ev<Menu>(MENU)
            if (Math.abs(s.barTop) > 1) bad.push(`${at}: after a scroll the bar is at ${s.barTop}px, not at the top`)
            if (!s.buttonOnTop) bad.push(`${at}: after a scroll the close button is covered or gone`)
            if (by === "keyboard") {
              await press(tab, "Escape")
              await settle(tab)
              const st = await menuState(tab)
              if (st.expanded !== "false" || !st.hidden) bad.push(`${at}: Escape did not close the menu`)
              if (!st.onButton) bad.push(`${at}: after Escape the focus is not on the menu button`)
            }
          } finally {
            await tab.close()
          }
        }
    expect(bad).toEqual([])
  })

  it("closes when the focus leaves it: Tab past the last control", async () => {
    const bad: string[] = []
    for (const lang of LANGS)
      for (const theme of THEMES) {
        const path = pathOf(lang, "home")
        const tab = await chrome.open(SITE + path, { width: 390, theme })
        try {
          await hydratedTheme(tab, lang, theme)
          const at = `${path} ${theme}`
          await tab.ev(`document.getElementById("menu").focus({ focusVisible: true })`)
          await press(tab, "Enter")
          await settle(tab)
          // the first link has the focus; Tab through the rest of the panel, the menu stays open
          const count = await tab.ev<number>(`document.getElementById("mnav").querySelectorAll("a[href], button").length`)
          for (let i = 1; i < count; i++) {
            await press(tab, "Tab")
            const st = await menuState(tab)
            if (st.expanded !== "true" || st.hidden) bad.push(`${at}: the menu closed after Tab ${i}, inside the panel`)
          }
          await press(tab, "Tab")
          await settle(tab)
          const st = await menuState(tab)
          const inside = await tab.ev<boolean>(`document.getElementById("mnav").contains(document.activeElement)`)
          if (inside) bad.push(`${at}: the last Tab stayed in the panel`)
          if (st.expanded !== "false" || !st.hidden) bad.push(`${at}: the menu stayed open when the focus left it`)
        } finally {
          await tab.close()
        }
      }
    expect(bad).toEqual([])
  })

  it("the button shows the menu icon when closed and an X when open, with its name and aria-expanded", async () => {
    const bad: string[] = []
    const NAMES = { en: ["Open menu", "Close menu"], id: ["Buka menu", "Tutup menu"] }
    const READ = `(() => {
      const b = document.getElementById("menu")
      const d = [...b.querySelectorAll("path")].map((p) => p.getAttribute("d")).join(" ")
      return { name: b.getAttribute("aria-label"), expanded: b.getAttribute("aria-expanded"), icon: d.includes("M18 6 6 18") ? "x" : d.includes("M4 12h16") ? "menu" : d }
    })()`
    for (const lang of LANGS)
      for (const theme of THEMES) {
        const path = pathOf(lang, "home")
        const tab = await chrome.open(SITE + path, { width: 390, theme })
        try {
          await hydratedTheme(tab, lang, theme)
          type B = { name: string; expanded: string; icon: string }
          const want = (open: boolean) => ({ name: NAMES[lang][open ? 1 : 0], expanded: String(open), icon: open ? "x" : "menu" })
          const steps: [string, boolean][] = [["closed", false], ["open", true], ["closed again", false]]
          for (const [step, open] of steps) {
            if (step !== "closed") {
              await click(tab, "#menu")
              await settle(tab)
            }
            const b = await tab.ev<B>(READ)
            if (JSON.stringify(b) !== JSON.stringify(want(open))) bad.push(`${path} ${theme} ${step}: ${JSON.stringify(b)}`)
          }
        } finally {
          await tab.close()
        }
      }
    expect(bad).toEqual([])
  })

  it("the menu button is hidden at 1440", async () => {
    const bad: string[] = []
    for (const lang of LANGS)
      for (const theme of THEMES) {
        const path = pathOf(lang, "home")
        const tab = await chrome.open(SITE + path, { width: 1440, theme })
        try {
          await hydratedTheme(tab, lang, theme)
          const shown = await tab.ev<boolean>(`!!document.getElementById("menu").getClientRects().length`)
          if (shown) bad.push(`${path} ${theme}: the menu button shows at 1440`)
        } finally {
          await tab.close()
        }
      }
    expect(bad).toEqual([])
  })
})

// The note's standard test: nav, tools, boxes, phone rows and the opaque ground.

const NAV_TEXT = { en: ["Product", "Pricing", "Compare", "Docs"], id: ["Produk", "Harga", "Perbandingan", "Dokumentasi"] }
const NAV_PAGES = ["home", "pricing", "compare", "docs"] as const
const WIDTHS = [1440, 390] as const

// Opens the phone menu at 390 by a pointer click; at 1440 does nothing.
async function openMenu(tab: Tab, width: number) {
  if (width >= 860) return
  await click(tab, "#menu")
  await settle(tab)
}

// The nav that is on screen (the bar at 1440, the menu at 390): its links, and whether each target loads.
const NAV = `(async () => {
  const nav = [...document.querySelectorAll(".site-header nav")].find((n) => n.getClientRects().length)
  if (!nav) return null
  const links = [...nav.querySelectorAll("a")]
  const ok = await Promise.all(links.map((a) => fetch(a.href).then((r) => r.ok, () => false)))
  return links.map((a, i) => ({ text: a.textContent.trim(), path: new URL(a.href).pathname, ok: ok[i] }))
})()`

const strip = (p: string) => p.replace(/\/$/, "") || "/"

describe("header standard: nav", () => {
  it("exactly the four links, in order, with their texts and working targets; no Download link", async () => {
    const bad: string[] = []
    for (const lang of LANGS)
      for (const theme of THEMES)
        for (const width of WIDTHS) {
          const path = pathOf(lang, "pricing")
          const tab = await chrome.open(SITE + path, { width, theme })
          try {
            await hydratedTheme(tab, lang, theme)
            await openMenu(tab, width)
            const links = await tab.ev<{ text: string; path: string; ok: boolean }[] | null>(NAV)
            const at = `${path} ${theme} ${width}`
            if (!links) {
              bad.push(`${at}: no nav on screen`)
              continue
            }
            const texts = links.map((l) => l.text)
            if (JSON.stringify(texts) !== JSON.stringify(NAV_TEXT[lang])) bad.push(`${at}: links ${texts.join(", ")}`)
            NAV_PAGES.forEach((p, i) => {
              const l = links[i]
              if (l && strip(l.path) !== strip(pathOf(lang, p))) bad.push(`${at}: ${l.text} goes to ${l.path}`)
              if (l && !l.ok) bad.push(`${at}: ${l.text} does not load`)
            })
          } finally {
            await tab.close()
          }
        }
    expect(bad).toEqual([])
  })
})

type Tool = { kind: string; name: string; tip: string | null; text: string; w: number; h: number; x: number; right: number; tipOnFocus: boolean }

// The tools on screen, in order: the header row at 1440, the menu row and Download at 390.
const TOOLS = `(() => {
  const vis = (e) => e && e.getClientRects().length
  const row = [...document.querySelectorAll(".head-tools")].find(vis)
  if (!row) return null
  const els = [...row.children].filter(vis)
  const dl = document.querySelector(".mnav-download")
  if (vis(dl)) els.push(dl)
  return els.map((e) => {
    const r = e.getBoundingClientRect()
    const isTheme = e.classList.contains("theme-btn")
    // the theme button: the shown pair's name, the tooltip from ::after, the text without its hidden names
    const tip = isTheme ? getComputedStyle(e, "::after").content.replace(/"/g, "") : e.dataset.tip
    let tipOnFocus = false
    if (tip) {
      e.focus({ focusVisible: true })
      const after = getComputedStyle(e, "::after")
      tipOnFocus = after.visibility === "visible" && after.opacity === "1" && after.content.includes(tip)
      e.blur()
    }
    const kind = e.classList.contains("tool-lang") ? "lang" : isTheme ? "theme" : e.getAttribute("aria-label") === "GitHub" ? "github" : "download"
    const name = isTheme ? ${THEME_NAME}(e) : e.getAttribute("aria-label") ?? e.textContent.trim()
    const bare = e.cloneNode(true)
    bare.querySelectorAll(".sr-only").forEach((s) => s.remove())
    const text = bare.textContent.trim()
    return { kind, name, tip: tip ?? null, text, w: r.width, h: r.height, x: r.x, right: r.right, tipOnFocus }
  })
})()`

describe("header standard: tools and boxes", () => {
  it("language, theme, GitHub, Download: names, tooltips on focus, 44 px boxes, equal gaps", async () => {
    const bad: string[] = []
    for (const lang of LANGS)
      for (const theme of THEMES)
        for (const width of WIDTHS) {
          const path = pathOf(lang, "home")
          const tab = await chrome.open(SITE + path, { width, theme })
          try {
            await hydratedTheme(tab, lang, theme)
            await openMenu(tab, width)
            const tools = await tab.ev<Tool[] | null>(TOOLS)
            const at = `${path} ${theme} ${width}`
            if (!tools) {
              bad.push(`${at}: no tools on screen`)
              continue
            }
            const kinds = tools.map((t) => t.kind).join(",")
            if (kinds !== "lang,theme,github,download") bad.push(`${at}: tools ${kinds}`)
            const want: Record<string, { name: string; tip: string | null; text: string }> = {
              lang: lang === "en" ? { name: "Bahasa Indonesia (ID)", tip: "Bahasa Indonesia", text: "ID" } : { name: "English (EN)", tip: "English", text: "EN" },
              theme: { name: theme === "dark" ? (lang === "en" ? "Switch to light theme" : "Ganti ke tema terang") : lang === "en" ? "Switch to dark theme" : "Ganti ke tema gelap", tip: "", text: "" },
              github: { name: "GitHub", tip: "GitHub", text: "" },
              download: { name: lang === "en" ? "Download" : "Unduh", tip: null, text: lang === "en" ? "Download" : "Unduh" },
            }
            want.theme.tip = want.theme.name
            for (const t of tools) {
              const w = want[t.kind]
              if (t.name !== w.name) bad.push(`${at}: ${t.kind} name "${t.name}"`)
              if (t.tip !== w.tip) bad.push(`${at}: ${t.kind} tooltip "${t.tip}"`)
              if (t.text !== w.text) bad.push(`${at}: ${t.kind} text "${t.text}"`)
              if (t.tip && !t.tipOnFocus) bad.push(`${at}: ${t.kind} tooltip does not show on focus`)
              if (Math.abs(t.h - 44) > 1) bad.push(`${at}: ${t.kind} is ${t.h}px high`)
              if (t.kind === "lang" && t.w < 44) bad.push(`${at}: language is ${t.w}px wide`)
            }
            const theme_ = tools.find((t) => t.kind === "theme"), gh = tools.find((t) => t.kind === "github")
            if (theme_ && gh && (Math.abs(theme_.w - gh.w) > 1 || Math.abs(theme_.h - gh.h) > 1)) bad.push(`${at}: theme ${theme_.w}x${theme_.h}, GitHub ${gh.w}x${gh.h}`)
            // the gaps between tools on one row (at 390 Download has a row of its own)
            const row = tools.filter((t) => width >= 860 || t.kind !== "download")
            const gaps = row.slice(1).map((t, i) => t.x - row[i].right)
            if (gaps.length && Math.max(...gaps) - Math.min(...gaps) > 1) bad.push(`${at}: gaps ${gaps.map((g) => g.toFixed(1)).join(", ")}`)
          } finally {
            await tab.close()
          }
        }
    expect(bad).toEqual([])
  })
})

describe("header standard: phone menu rows", () => {
  it("links, then Download, then the tools; rows plain, 52 px or more, a divider under each; current page semibold", async () => {
    const bad: string[] = []
    for (const lang of LANGS)
      for (const theme of THEMES) {
        const path = pathOf(lang, "compare")
        const tab = await chrome.open(SITE + path, { width: 390, theme })
        try {
          await hydratedTheme(tab, lang, theme)
          await openMenu(tab, 390)
          type Row = { text: string; h: number; icon: boolean; bg: string; divider: string; current: boolean; weight: number }
          const r = await tab.ev<{ order: string[]; small: string[]; rows: Row[] }>(`(() => {
            const panel = document.getElementById("mnav").firstElementChild
            const order = [...panel.children].map((c) => c.tagName === "NAV" ? "nav" : c.classList.contains("mnav-download") ? "download" : c.classList.contains("mnav-tools") ? "tools" : c.className)
            const small = [...panel.querySelectorAll("a, button")].filter((e) => { const b = e.getBoundingClientRect(); return b.width < 44 || b.height < 44 }).map((e) => e.getAttribute("aria-label") || e.textContent.trim())
            const rows = [...panel.querySelectorAll("nav a")].map((a) => { const cs = getComputedStyle(a); return { text: a.textContent.trim(), h: a.getBoundingClientRect().height, icon: !!a.querySelector("svg, img"), bg: cs.backgroundColor, divider: cs.borderBottomWidth + " " + cs.borderBottomStyle, current: a.getAttribute("aria-current") === "page", weight: Number(cs.fontWeight) } })
            return { order, small, rows }
          })()`)
          const at = `${path} ${theme}`
          if (r.order.join(",") !== "nav,download,tools") bad.push(`${at}: menu order ${r.order.join(",")}`)
          if (r.small.length) bad.push(`${at}: targets under 44px: ${r.small.join(", ")}`)
          for (const row of r.rows) {
            if (row.h < 52) bad.push(`${at}: ${row.text} row ${row.h}px`)
            if (row.icon) bad.push(`${at}: ${row.text} has an icon`)
            if (row.bg !== "rgba(0, 0, 0, 0)") bad.push(`${at}: ${row.text} has a ground ${row.bg}`)
            if (row.divider !== "1px solid") bad.push(`${at}: ${row.text} divider ${row.divider}`)
            if (row.current !== (row.text === NAV_TEXT[lang][2])) bad.push(`${at}: ${row.text} aria-current ${row.current}`)
            if (row.current ? row.weight < 600 : row.weight >= 600) bad.push(`${at}: ${row.text} weight ${row.weight}`)
          }
        } finally {
          await tab.close()
        }
      }
    expect(bad).toEqual([])
  })
})

describe("header standard: opaque ground", () => {
  it("the header ground is opaque --surface-page, the same at five x positions, with dark content scrolled near it", async () => {
    const bad: string[] = []
    for (const lang of LANGS)
      for (const theme of THEMES)
        for (const width of WIDTHS) {
          const path = pathOf(lang, "home")
          const tab = await chrome.open(SITE + path, { width, theme })
          try {
            await hydratedTheme(tab, lang, theme)
            const r = await tab.ev<{ grounds: string[]; page: string; inside: boolean[] }>(`(() => {
              // a dark block placed under the header's box, as a dark section scrolled under it would be
              const header = document.querySelector(".site-header")
              const box = header.getBoundingClientRect()
              const block = document.createElement("div")
              block.style.cssText = "position:fixed;left:0;right:0;top:0;height:" + box.height + "px;background:#000;z-index:0"
              document.body.prepend(block)
              const probe = (v) => { const d = document.createElement("i"); d.style.color = v; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c }
              const ground = (el) => { for (let e = el; e; e = e.parentElement) { const c = getComputedStyle(e).backgroundColor; if (c !== "rgba(0, 0, 0, 0)") return c } return "none" }
              const y = box.top + 3
              const xs = [0.02, 0.25, 0.5, 0.75, 0.98].map((f) => box.width * f)
              const hits = xs.map((x) => document.elementFromPoint(x, y))
              const out = { grounds: hits.map(ground), page: probe(getComputedStyle(document.documentElement).getPropertyValue("--surface-page")), inside: hits.map((h) => !!h && header.contains(h)) }
              block.remove()
              return out
            })()`)
            const at = `${path} ${theme} ${width}`
            if (r.inside.includes(false)) bad.push(`${at}: the dark block shows through at ${r.inside.map((v, i) => (v ? "" : i)).join(" ")}`)
            if (new Set(r.grounds).size !== 1) bad.push(`${at}: grounds differ ${r.grounds.join(" | ")}`)
            if (r.grounds[0] !== r.page) bad.push(`${at}: ground ${r.grounds[0]}, not --surface-page ${r.page}`)
          } finally {
            await tab.close()
          }
        }
    expect(bad).toEqual([])
  })
})

describe("header standard: the fold at 860 px", () => {
  it("at 860 the open bar fits one row with the standard's gaps, nothing overflows or wraps; at 859 it has folded", async () => {
    const bad: string[] = []
    for (const lang of LANGS)
      for (const theme of THEMES)
        for (const width of [860, 859]) {
          const tab = await chrome.open(SITE + pathOf(lang, "home"), { width, theme })
          try {
            await hydratedTheme(tab, lang, theme)
            const r = await tab.ev<{ menu: boolean; links: boolean; tools: boolean; sideways: boolean; problems: string[] }>(`(() => {
              const vis = (e) => !!e && e.getClientRects().length > 0
              const out = { menu: vis(document.getElementById("menu")), links: vis(document.querySelector(".nav-links")), tools: vis(document.querySelector(".head-actions > .head-tools")), sideways: document.documentElement.scrollWidth > innerWidth, problems: [] }
              if (!out.links) return out
              const bar = document.querySelector(".site-header .bar").getBoundingClientRect()
              const links = [...document.querySelectorAll(".nav-links a")], tools = [...document.querySelectorAll(".head-actions > .head-tools > *")]
              const parts = [document.querySelector(".site-header .logo"), ...links, ...tools]
              const r = parts.map((e) => e.getBoundingClientRect())
              for (let i = 1; i < r.length; i++) if (r[i].left < r[i - 1].right - 0.5) out.problems.push(parts[i].textContent.trim() + " overlaps the part before it")
              parts.forEach((e, i) => { if (r[i].top < bar.top - 0.5 || r[i].bottom > bar.bottom + 0.5 || r[i].right > bar.right + 0.5) out.problems.push(e.textContent.trim() + " leaves the bar") })
              links.forEach((a) => { if (a.scrollWidth > a.clientWidth + 0.5 || a.getBoundingClientRect().height > 46) out.problems.push(a.textContent.trim() + " overflows or wraps") })
              const gap = (els) => els.slice(1).map((e, i) => e.getBoundingClientRect().left - els[i].getBoundingClientRect().right)
              gap(links).forEach((g) => { if (Math.abs(g - 4) > 1) out.problems.push("nav gap " + g.toFixed(1)) })
              gap(tools).forEach((g) => { if (Math.abs(g - 8) > 1) out.problems.push("tool gap " + g.toFixed(1)) })
              return out
            })()`)
            const at = `${lang} ${theme} ${width}`
            const full = width >= 860
            if (r.menu === full) bad.push(`${at}: the menu button ${r.menu ? "shows" : "is hidden"}`)
            if (r.links !== full || r.tools !== full) bad.push(`${at}: links ${r.links}, tools ${r.tools}`)
            if (r.sideways) bad.push(`${at}: the page scrolls sideways`)
            for (const p of r.problems) bad.push(`${at}: ${p}`)
          } finally {
            await tab.close()
          }
        }
    expect(bad).toEqual([])
  })
})
