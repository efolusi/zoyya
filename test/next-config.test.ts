import { existsSync, readdirSync, readFileSync } from "node:fs"
import { afterEach, describe, expect, it, vi } from "vitest"
import config, { CONTENT_SECURITY_POLICY, SECURITY_HEADERS, releaseOf } from "../next.config"
import { parsePolicy } from "../lib/csp-test-support"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

// The policy, written out here on purpose: a change to it is a decision, so it changes in two places.
const POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "script-src-attr 'none'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ")

describe("the headers rule", () => {
  it("is one rule that covers every path", async () => {
    const rules = await config.headers?.()
    expect(rules).toEqual([{ source: "/:path*", headers: SECURITY_HEADERS }])
  })

  it("sends these seven headers with these values, and no other", () => {
    expect(Object.fromEntries(SECURITY_HEADERS.map((h) => [h.key, h.value]))).toEqual({
      "Content-Security-Policy": POLICY,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
      "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
      "Cross-Origin-Opener-Policy": "same-origin",
    })
    expect(SECURITY_HEADERS).toHaveLength(7)
  })

  it("sends HSTS with the value of the efolusi.com zone: one year, subdomains, no preload", () => {
    // hosting.md sets HSTS once for every efolusi.com host; the Worker must not send a second value.
    const hsts = SECURITY_HEADERS.find((h) => h.key === "Strict-Transport-Security")?.value
    expect(hsts).toBe("max-age=31536000; includeSubDomains")
    expect(hsts).not.toMatch(/preload/i)
  })

  it("sends no header twice", () => {
    const keys = SECURITY_HEADERS.map((h) => h.key.toLowerCase())
    expect(new Set(keys).size).toBe(keys.length)
  })

  it("does not advertise the framework", () => {
    expect(config.poweredByHeader).toBe(false)
  })
})

describe("the Content-Security-Policy", () => {
  const policy = parsePolicy(CONTENT_SECURITY_POLICY)

  it("is the text this test pins", () => {
    expect(CONTENT_SECURITY_POLICY).toBe(POLICY)
  })

  it("closes what the site does not use", () => {
    expect(policy.get("default-src")).toEqual(["'self'"])
    expect(policy.get("frame-ancestors")).toEqual(["'none'"])
    expect(policy.get("object-src")).toEqual(["'none'"])
    expect(policy.get("base-uri")).toEqual(["'self'"])
    expect(policy.get("form-action")).toEqual(["'self'"])
    // Inline event handlers (onclick="...") stay refused although inline <script> is allowed.
    expect(policy.get("script-src-attr")).toEqual(["'none'"])
  })

  it("lets scripts come from the site, from inline scripts and from the analytics host only", () => {
    // 'unsafe-inline' is here because the pages are prerendered: Next writes its page data into each
    // page as inline <script> elements, the theme script is inline so the theme is set before the first
    // paint, and a prerendered page cannot carry a per-request nonce.
    expect(policy.get("script-src")).toEqual(["'self'", "'unsafe-inline'", "https://static.cloudflareinsights.com"])
  })

  it("lets styles, fonts and images come from the site only: no inline style, no data: image", () => {
    expect(policy.get("style-src")).toEqual(["'self'"])
    expect(policy.get("font-src")).toEqual(["'self'"])
    expect(policy.get("img-src")).toEqual(["'self'"])
  })

  it("lets the page talk to itself and to the analytics host only", () => {
    expect(policy.get("connect-src")).toEqual(["'self'", "https://cloudflareinsights.com"])
  })

  it("never allows eval, a wildcard, a whole scheme, a plain-http host or a data: or blob: source", () => {
    for (const [directive, sources] of policy) {
      for (const source of sources) {
        expect(source, directive).not.toMatch(/unsafe-eval|wasm-unsafe-eval|unsafe-hashes|\*|^https?:$|^http:|^data:|^blob:/)
      }
    }
  })

  it("names no origin other than the two Cloudflare analytics hosts", () => {
    const origins = [...policy.values()].flat().filter((source) => /^https?:\/\//.test(source))
    expect([...new Set(origins)].sort()).toEqual(["https://cloudflareinsights.com", "https://static.cloudflareinsights.com"])
  })

  it("is one line without a trailing semicolon, so no browser reads an empty directive", () => {
    expect(CONTENT_SECURITY_POLICY).not.toMatch(/[\n\r]|;\s*$|;;/)
  })
})

describe("the release marker of /healthz", () => {
  const sha = "0123456789abcdef0123456789abcdef01234567"

  it("is the commit GitHub Actions builds, so the deploy workflow needs no change", async () => {
    vi.stubEnv("GITHUB_SHA", sha)
    vi.resetModules()
    expect((await import("../next.config")).default.env?.RELEASE_SHA).toBe(sha)
  })

  it("is dev for a build outside CI, and for anything that is not a full commit", async () => {
    for (const value of ["", "main", sha.slice(0, 7), sha.toUpperCase()]) {
      vi.stubEnv("GITHUB_SHA", value)
      vi.resetModules()
      expect((await import("../next.config")).default.env?.RELEASE_SHA, value).toBe("dev")
    }
    expect(releaseOf(undefined)).toBe("dev")
    expect(releaseOf(sha)).toBe(sha)
  })
})

describe("the global 404", () => {
  // Without `experimental.globalNotFound` the build warns and the 404 becomes Next's bare page (no
  // <html lang>, no branding), still with status 404. The unit tests do not build, so this is the
  // only thing that would notice a later Next release renaming or dropping the flag.
  it("is on, and its file is there", () => {
    expect(config.experimental).toMatchObject({ globalNotFound: true })
    expect(existsSync("app/global-not-found.tsx")).toBe(true)
    expect(readFileSync("app/global-not-found.tsx", "utf8")).toContain("export default function GlobalNotFound")
  })

  it("is on a Next release that has it: the version is pinned exactly, so a change is a decision", () => {
    expect(JSON.parse(readFileSync("package.json", "utf8")).dependencies.next).toMatch(/^\d+\.\d+\.\d+$/)
  })

  it("has no redirect and no rewrite: the site is two pages and a health check", () => {
    expect(config.redirects).toBeUndefined()
    expect(config.rewrites).toBeUndefined()
  })
})

describe("the Meridian package", () => {
  it("is imported module by module, so a page loads only the part it uses, not the whole package", () => {
    const files = readdirSync("components", { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".tsx")).map((f) => `components/${f}`)
    expect(files.length).toBeGreaterThan(5)
    for (const file of [...files, "app/globals.css"]) expect(readFileSync(file, "utf8"), file).not.toMatch(/from "@efolusi\/meridian"|meridian\/(styles|components)\.css/)
  })
})
