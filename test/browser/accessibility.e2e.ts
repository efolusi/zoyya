import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { PUBLIC_PATHS } from "../../app/sitemap"
import { Chrome, type View } from "./chrome"

// The automatic accessibility check: axe-core on every page of the sitemap, in light and dark, at 390 and 1280 px.
// A violation of impact serious or critical under WCAG 2.0, 2.1 and 2.2 A and AA fails; moderate and minor ones
// are printed. The page list is the sitemap's, so a new page is checked without a change here. axe-core comes
// with @axe-core/playwright, the package every product site uses for this check; this site drives Chrome over
// the DevTools protocol (chrome.ts), so the test loads axe-core's own script into the tab and runs it there.
// Automated rules find only part of the problems: the keyboard and screen reader walks still apply.

const SITE = process.env.SITE_URL
if (!SITE) throw new Error("SITE_URL is not set: start the built site (next start) and point SITE_URL at it")

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]
const FAILING = new Set(["serious", "critical"])
const VIEWS: View[] = [390, 1280].flatMap((width) => (["light", "dark"] as const).map((theme) => ({ width, theme })))

const require = createRequire(import.meta.url)
const axeDir = dirname(createRequire(require.resolve("@axe-core/playwright")).resolve("axe-core"))
const AXE = readFileSync(join(axeDir, "axe.min.js"), "utf8")

type Found = { id: string; impact: string; help: string; nodes: string[] }

let chrome: Chrome
beforeAll(async () => {
  chrome = await Chrome.start()
})
afterAll(async () => {
  await chrome?.stop()
})

describe("the automatic accessibility check", () => {
  it("has the pages of the sitemap under /en and /id", () => {
    expect(PUBLIC_PATHS).toContain("/en")
    expect(PUBLIC_PATHS).toContain("/id")
  })

  for (const path of PUBLIC_PATHS)
    it(`${path} has no serious or critical violation`, async () => {
      const failed: string[] = []
      for (const view of VIEWS) {
        const tab = await chrome.open(SITE + path, view)
        try {
          await tab.ev(`${AXE};1`)
          const found = await tab.ev<Found[]>(`axe.run(document, { runOnly: { type: "tag", values: ${JSON.stringify(TAGS)} }, resultTypes: ["violations"] })
            .then((r) => r.violations.map((v) => ({ id: v.id, impact: v.impact ?? "", help: v.help, nodes: v.nodes.slice(0, 5).map((n) => n.target.join(" ")) })))`)
          for (const v of found) {
            const line = `${path} ${view.width}px ${view.theme}: [${v.impact}] ${v.id}: ${v.help} (${v.nodes.join(", ")})`
            if (FAILING.has(v.impact)) failed.push(line)
            else console.log(line)
          }
        } finally {
          await tab.close()
        }
      }
      expect(failed, "serious or critical accessibility violations").toEqual([])
    })
})
