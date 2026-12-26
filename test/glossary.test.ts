import { readdirSync, readFileSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

// The shared glossary (bahasa-indonesia skill, words.md) says "command line" in Indonesian text, never
// "baris perintah". Every Indonesian string of the site lives in the source of app/, components/ and lib/
// (pages, titles, meta descriptions, the docs). Legal text that follows the shared legal base is left out:
// a path with "legal" in it is not read.
const ROOTS = ["app", "components", "lib"]
const BANNED = /baris\s+perintah/i

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return files(path)
    return /\.(tsx?|mdx?|json|txt)$/.test(name) && !/legal/i.test(path) ? [path] : []
  })
}

describe("glossary: command line", () => {
  it("no non-legal Indonesian string says baris perintah", () => {
    const hits = ROOTS.flatMap(files).flatMap((path) =>
      readFileSync(path, "utf8")
        .split("\n")
        .flatMap((line, i) => (BANNED.test(line) ? [`${path}:${i + 1}`] : [])),
    )
    expect(hits).toEqual([])
  })
})
