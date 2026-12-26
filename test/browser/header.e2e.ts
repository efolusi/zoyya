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

async function pressEnter(tab: Tab) {
  await tab.send("Input.dispatchKeyEvent", { type: "keyDown", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" })
  await tab.send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter", windowsVirtualKeyCode: 13 })
}

const settle = (tab: Tab) => tab.ev("new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(1))))")

// The theme button that is on screen: its icon and its name.
const THEME = `(() => {
  const b = [...document.querySelectorAll(".theme-btn")].find((e) => e.getClientRects().length)
  if (!b) return null
  return { name: b.getAttribute("aria-label"), tip: b.dataset.tip, icon: b.querySelector("svg")?.outerHTML ?? "" }
})()`

describe("header: theme control", () => {
  it("shows the theme a click switches to, and icon and name swap after a click", async () => {
    const bad: string[] = []
    for (const lang of LANGS)
      for (const theme of THEMES) {
        const path = pathOf(lang, "home")
        const tab = await chrome.open(SITE + path, { width: 1440, theme })
        try {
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

type Menu = { focused: string; ring: boolean; first: string; barTop: number; buttonOnTop: boolean; panel: number; content: number; expanded: string | null }

// The state of the open phone menu: focus and ring, the bar, the panel height against its content.
const MENU = `(() => {
  const panel = document.getElementById("mnav")
  const button = document.getElementById("menu")
  const bar = document.querySelector(".site-header .bar")
  const first = panel.querySelector("a[href]")
  const a = document.activeElement
  const b = button.getBoundingClientRect()
  const hit = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)
  const cs = getComputedStyle(panel)
  const wrap = panel.firstElementChild.getBoundingClientRect().height
  const content = wrap + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) + parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth)
  return {
    focused: a === first ? "first link" : a ? a.tagName + "." + a.className : "none",
    ring: a ? a.matches(":focus-visible") : false,
    first: first?.textContent ?? "",
    barTop: bar.getBoundingClientRect().top,
    buttonOnTop: !!hit && button.contains(hit),
    panel: panel.getBoundingClientRect().height,
    content,
    expanded: button.getAttribute("aria-expanded"),
  }
})()`

describe("header: phone menu", () => {
  it("on open focuses the first link (ring only by keyboard), keeps the bar on top, and is as tall as its content", async () => {
    const bad: string[] = []
    for (const lang of LANGS)
      for (const theme of THEMES)
        for (const by of ["keyboard", "pointer"] as const) {
          const path = pathOf(lang, "home")
          const tab = await chrome.open(SITE + path, { width: 390, theme })
          try {
            await tab.ev("window.scrollTo(0, 600)")
            if (by === "keyboard") {
              await tab.ev(`document.getElementById("menu").focus({ focusVisible: true })`)
              await pressEnter(tab)
            } else {
              await tab.ev("window.scrollTo(0, 0)")
              await click(tab, "#menu")
            }
            await settle(tab)
            const m = await tab.ev<Menu>(MENU)
            const at = `${path} ${theme} ${by}`
            if (m.expanded !== "true") bad.push(`${at}: the menu did not open`)
            if (m.focused !== "first link") bad.push(`${at}: focus is on ${m.focused}, not the first link`)
            if (by === "keyboard" && !m.ring) bad.push(`${at}: no ring on the first link`)
            if (by === "pointer" && m.ring) bad.push(`${at}: a ring after a pointer open`)
            if (Math.abs(m.barTop) > 1) bad.push(`${at}: the bar is at ${m.barTop}px, not at the top`)
            if (!m.buttonOnTop) bad.push(`${at}: the close button is covered`)
            if (Math.abs(m.panel - m.content) > 1) bad.push(`${at}: panel ${m.panel}px, content ${m.content}px`)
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
          const shown = await tab.ev<boolean>(`!!document.getElementById("menu").getClientRects().length`)
          if (shown) bad.push(`${path} ${theme}: the menu button shows at 1440`)
        } finally {
          await tab.close()
        }
      }
    expect(bad).toEqual([])
  })
})
