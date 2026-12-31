import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import * as addresses from "../lib/addresses"
import { attrs, SITE } from "./site"

// Every link of the page goes to a host that exists. A host is on this list only after it was asked
// for and answered (200) on 2026-12-19; the site's own host answers after its first deploy. A new
// host is a decision: add it here with the check.
const HOSTS = new Set([
  "zoyya.efolusi.com", // this site
  "efolusi.com", // the company, the terms and the privacy policy
  "github.com", // the source, the issues, the licence, the security policy
  "example.com", // the reserved example host a reader asks for in the first-use guide; answered 200 on 2026-12-31
  "static.cloudflareinsights.com", // Cloudflare Web Analytics beacon, allowed by the CSP
  "cloudflareinsights.com", // where the beacon posts, allowed by the CSP
  // the sources under the table of the compare page, the only page that names other firewalls; answered 200 on 2026-12-30
  "www.obdev.at",
  "help.obdev.at",
  "obdev.at",
  "objective-see.org",
])
// Hosts the product does not have, that lead a visitor nowhere: an app host and a sign-in host
// (zoyya has no app and no account), and an old domain.
const NO_HOSTS = /app\.zoyya\.|my\.efolusi\.com|sso\.efolusi\.com|zoyya\.xyz|efolusi\.dev/

const ROOTS = ["app", "components", "lib", "next.config.ts", "wrangler.jsonc"]

function files(path: string): string[] {
  if (statSync(path).isFile()) return [path]
  return readdirSync(path).flatMap((name) => files(join(path, name)))
}
const scanned = () => ROOTS.flatMap(files).filter((file) => /\.(tsx?|mjs|jsonc|svg|css)$/.test(file))

/** Hosts named by an absolute address in a text. A bare "x.y" in prose is not one. */
function hostsIn(text: string): string[] {
  return [...text.matchAll(/https?:\/\/([a-z0-9.-]+[a-z0-9])/gi)].map((m) => m[1].toLowerCase())
}

describe("addresses", () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it("sends every link of every page to a host that answers", () => {
    for (const p of SITE) {
      for (const href of attrs(p.html, "href")) for (const host of hostsIn(href)) expect(HOSTS.has(host), `${p.path}: ${host}`).toBe(true)
    }
  })

  it("sends every address the source names to a host on the list", () => {
    const unknown = scanned().flatMap((file) =>
      hostsIn(readFileSync(file, "utf8"))
        // The xmlns of an SVG, the schema of a config file and the vocabulary of the JSON-LD name a standard, not a link.
        .filter((host) => !["www.w3.org", "json.schemastore.org", "schema.org"].includes(host))
        .filter((host) => !HOSTS.has(host))
        .map((host) => `${file}: ${host}`),
    )
    expect(unknown).toEqual([])
  })

  it("names no host the product does not have", () => {
    const hits = scanned().filter((file) => NO_HOSTS.test(readFileSync(file, "utf8")))
    expect(hits).toEqual([])
    expect(NO_HOSTS.test("my.efolusi.com")).toBe(true)
  })

  it("keeps every address of ours in one file: the other files read from lib/addresses.ts", () => {
    // Ours: the repositories of sgnd and efolusi on GitHub, and efolusi.com. The pages of other products the compare
    // page cites stay on that page, the one page that names them.
    const spelled = scanned()
      .filter((file) => !file.startsWith("lib/addresses.ts") && file !== "next.config.ts" && file !== "wrangler.jsonc" && !file.endsWith(".svg"))
      .filter((file) => /https?:\/\/(github\.com\/(sgnd|efolusi)\b|efolusi\.com)/.test(readFileSync(file, "utf8")))
    expect(spelled).toEqual([])
  })

  it("spells out one email address, the contact of every Efolusi product site, and only in lib/addresses.ts", () => {
    const found = scanned().flatMap((file) => (readFileSync(file, "utf8").match(/[\w.-]+@[\w-]+\.[a-z]{2,}/g) ?? []).map((m) => `${file}: ${m}`))
    expect(found.map((f) => f.replace(/^.*\/(lib\/addresses\.ts)/, "$1"))).toEqual(["lib/addresses.ts: hi@efolusi.com"])
    expect(addresses.CONTACT_EMAIL).toBe("hi@efolusi.com")
  })

  it("names the contact address and an Open an issue link on every page, in the footer", () => {
    for (const p of SITE) {
      const help = /<div class="foot-col" id="contact">([\s\S]*?)<\/div>/.exec(p.html)?.[1] ?? ""
      expect(attrs(help, "href"), p.path).toEqual([`mailto:${addresses.CONTACT_EMAIL}`, addresses.ISSUES_URL])
      expect(help, p.path).toContain(p.lang === "en" ? "Open an issue" : "Buka issue")
    }
  })

  it("links the Efolusi terms and privacy policy in the language of the page, on every page", () => {
    for (const p of SITE) {
      expect(attrs(p.html, "href"), p.path).toContain(addresses.PLATFORM_TERMS_URL[p.lang])
      expect(attrs(p.html, "href"), p.path).toContain(addresses.PLATFORM_PRIVACY_URL[p.lang])
    }
  })

  it("keeps the site address on zoyya.efolusi.com when no override is set", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "")
    vi.resetModules()
    const { siteOrigin, isProductionHost } = await import("../lib/seo/hosts")
    expect(siteOrigin()).toBe("https://zoyya.efolusi.com")
    expect(isProductionHost()).toBe(true)
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "http://localhost:3000")
    expect(siteOrigin()).toBe("http://localhost:3000")
    expect(isProductionHost()).toBe(false)
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "not a url")
    expect(siteOrigin()).toBe("https://zoyya.efolusi.com")
  })
})
