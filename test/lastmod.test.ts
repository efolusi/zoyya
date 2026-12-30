import { execFileSync } from "node:child_process"
import { existsSync, mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import { lastModifiedFromGit, pageSources } from "../lib/seo/lastmod-git"
import { pageLastModified } from "../lib/seo/lastmod"
import { PAGES } from "../lib/site/i18n"

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe("the date a page last changed", () => {
  it("is read from the files that hold the page's words, each of which exists", () => {
    for (const page of PAGES) for (const file of pageSources(page)) expect(existsSync(file), file).toBe(true)
    expect(pageSources("home")).toEqual(["components/site/pages/home.tsx", "app/(en)/en/page.tsx", "app/(id)/id/page.tsx"])
  })

  it("is the committer date of the last commit that changed them, in a full clone", () => {
    const shallow = execFileSync("git", ["rev-parse", "--is-shallow-repository"], { encoding: "utf8" }).trim()
    const dates = lastModifiedFromGit()
    if (shallow === "true") return expect(dates).toEqual({})
    for (const page of PAGES) {
      const expected = execFileSync("git", ["log", "-1", "--format=%cs", "--", ...pageSources(page)], { encoding: "utf8" }).trim()
      expect(dates[page], page).toBe(expected || undefined)
    }
  })

  it("is left out, never guessed, where there is no history: no git, or a shallow clone", () => {
    const dir = mkdtempSync(join(tmpdir(), "zoyya-lastmod-"))
    try {
      expect(lastModifiedFromGit(dir)).toEqual({})
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it("reads only well-formed dates from the build's map", () => {
    expect(pageLastModified("docs", JSON.stringify({ docs: "2026-12-23" }))).toBe("2026-12-23")
    expect(pageLastModified("docs", JSON.stringify({ docs: "yesterday" }))).toBeUndefined()
    expect(pageLastModified("docs", "{}")).toBeUndefined()
    expect(pageLastModified("docs", "not json")).toBeUndefined()
    expect(pageLastModified("docs", undefined)).toBeUndefined()
  })

  it("goes into the sitemap as lastmod for each page, in both languages", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "")
    vi.stubEnv("PAGE_LASTMOD", JSON.stringify({ home: "2026-12-20", docs: "2026-12-23" }))
    vi.resetModules()
    const sitemap = (await import("../app/sitemap")).default()
    const at = (url: string) => sitemap.find((e) => e.url === url)
    expect(at("https://zoyya.efolusi.com/en")?.lastModified).toBe("2026-12-20")
    expect(at("https://zoyya.efolusi.com/id/docs")?.lastModified).toBe("2026-12-23")
    expect(at("https://zoyya.efolusi.com/en/pricing")).not.toHaveProperty("lastModified")
  })
})
