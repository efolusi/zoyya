import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { THEME_STORAGE_KEY } from "../lib/theme"

// The answer "What does this site store on my device?" says: no form, no sign-in, no cookies, and
// the only thing stored is the light or dark choice. These tests read the source of the site, so the
// answer cannot stay once the code does something else.

const ROOTS = ["app", "components", "lib"]
const EXTRA = ["next.config.ts", "open-next.config.ts"]

/** The source files of the site, without comments (a comment may name what the file avoids). */
function sources(): [string, string][] {
  const out: [string, string][] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (/\.(ts|tsx)$/.test(name)) out.push([path, strip(readFileSync(path, "utf8"))])
    }
  }
  ROOTS.forEach(walk)
  for (const file of EXTRA) out.push([file, strip(readFileSync(file, "utf8"))])
  return out
}

function strip(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\/|(?<![:"'`])\/\/.*$/gm, "")
}

// The test files and this folder's helpers are not part of the site.
const files = sources().filter(([path]) => !path.endsWith("csp-test-support.ts"))

describe("what the site stores on a device", () => {
  it("reads the source files it means to read", () => {
    const names = files.map(([path]) => path)
    expect(names).toContain("components/shared/theme-provider.tsx")
    expect(names).toContain("lib/theme.ts")
    expect(names).toContain("next.config.ts")
  })

  it("sets and reads no cookie", () => {
    for (const [path, code] of files) {
      expect(code, path).not.toMatch(/document\.cookie|\bcookies\s*\(|set-cookie|cookieStore/i)
    }
  })

  it("keeps nothing in the browser but the theme choice", () => {
    let calls = 0
    for (const [path, code] of files) {
      expect(code, path).not.toMatch(/sessionStorage|indexedDB|caches\.open|navigator\.serviceWorker|openDatabase/)
      for (const m of code.matchAll(/localStorage\s*\.\s*(getItem|setItem|removeItem|clear|key)\s*\(([^)]*)/g)) {
        calls++
        expect(["getItem", "setItem"], `${path}: ${m[0]}`).toContain(m[1])
        // The key is the constant of lib/theme.ts, or the same name once it is bound in the provider.
        const key = m[2].split(",")[0].trim()
        expect(key, `${path}: ${m[0]}`).toMatch(/^(STORAGE_KEY|THEME_STORAGE_KEY|\$\{JSON\.stringify\(\s*THEME_STORAGE_KEY)$/)
      }
    }
    // The provider reads and writes it, and the script of the <head> reads it: nothing is missed by a changed pattern.
    expect(calls).toBeGreaterThanOrEqual(3)
    expect(THEME_STORAGE_KEY).toBe("zoyya_theme")
  })

  it("stores only the two values of the theme", () => {
    const provider = files.find(([path]) => path === "components/shared/theme-provider.tsx")?.[1] ?? ""
    for (const m of provider.matchAll(/setItem\s*\(\s*STORAGE_KEY\s*,\s*([^)]*)\)/g)) expect(m[1].trim()).toBe("newTheme")
    expect(readFileSync("lib/theme.ts", "utf8")).toContain('v==="light"||v==="dark"')
  })

  it("has no form and no sign-in in the source", () => {
    for (const [path, code] of files) {
      // The search of the docs is the one input: a search field that filters the links of the page and sends nothing.
      const own = path === "components/site/docs/search.tsx" ? code.replace(/<input\b(?=[\s\S]*?type="search")/, "") : code
      expect(own, path).not.toMatch(/<form\b|<input\b|<textarea\b|type="password"|\bsignIn\b|["'`]\/(login|signin|signup)\b/i)
    }
  })

  it("sends nothing from its own code: no fetch, no beacon, no analytics script (Cloudflare adds its Web Analytics beacon itself)", () => {
    for (const [path, code] of files) {
      if (path === "next.config.ts") continue
      expect(code, path).not.toMatch(/\bfetch\s*\(|sendBeacon|XMLHttpRequest|WebSocket|EventSource|<script[^>]*\ssrc=|gtag|plausible|posthog|mixpanel/i)
    }
    // The one script file a page loads is the moments module of the home page, from the site itself.
    expect(readFileSync("components/site/controls.tsx", "utf8")).toContain('export const MOMENTS_SRC = "/assets/moments/moments.js"')
    for (const file of ["moments.js", "lib.js", "letters-assemble/moment.js", "iris-opens/moment.js"]) {
      const code = readFileSync(join("public/assets/moments", file), "utf8")
      expect(code, file).not.toMatch(/\bfetch\s*\(|sendBeacon|XMLHttpRequest|WebSocket|EventSource|https?:\/\//)
    }
  })
})
