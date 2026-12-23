import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import manifest from "../app/manifest"
import { ICON_VERSION, siteMetadata } from "../lib/site/meta"

// The favicon set of efolusi/efolusi (brand/logos/favicons/zoyya), copied into public/ as is.
describe("the favicon set", () => {
  const bytes = (name: string) => readFileSync(`public/${name}`)

  it("has an ICO with 16, 32 and 48 px in it, at the root where readers ask for it", () => {
    const ico = bytes("favicon.ico")
    expect([...ico.subarray(0, 4)]).toEqual([0, 0, 1, 0])
    const count = ico.readUInt16LE(4)
    const sizes = Array.from({ length: count }, (_, i) => ico[6 + i * 16] || 256)
    expect(sizes.sort((a, b) => a - b)).toEqual([16, 32, 48])
  })

  it.each([
    ["apple-touch-icon.png", 180],
    ["icon-192.png", 192],
    ["icon-512.png", 512],
    ["icon-maskable-512.png", 512],
  ])("has %s, a PNG of %i px", (name, size) => {
    const png = bytes(name)
    expect(png.subarray(1, 4).toString()).toBe("PNG")
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size])
  })

  it("has one SVG icon that switches to the dark box on a dark device", () => {
    const svg = bytes("icon.svg").toString()
    expect(svg).toContain('fill="#545A2A"')
    expect(svg).toContain("@media (prefers-color-scheme:dark){.box{fill:#C3C88A}}")
  })

  it("names the icons in the head, with the release of the logo files", () => {
    expect(ICON_VERSION).toBe("2026-12-24")
    const meta = siteMetadata("en")
    expect(meta.icons).toEqual({
      icon: [
        { url: "/favicon.ico?v=2026-12-24", sizes: "32x32" },
        { url: "/icon.svg?v=2026-12-24", type: "image/svg+xml" },
      ],
      apple: "/apple-touch-icon.png?v=2026-12-24",
    })
    expect(meta.manifest).toBe("/manifest.webmanifest")
  })

  it("lists the manifest icons: two for any purpose and one maskable, each a file that exists", () => {
    const icons = manifest().icons ?? []
    expect(icons.map((i) => [i.src, i.sizes, i.purpose])).toEqual([
      ["/icon-192.png?v=2026-12-24", "192x192", "any"],
      ["/icon-512.png?v=2026-12-24", "512x512", "any"],
      ["/icon-maskable-512.png?v=2026-12-24", "512x512", "maskable"],
    ])
    for (const icon of icons) expect(bytes(icon.src.slice(1).split("?")[0]).length).toBeGreaterThan(100)
  })
})
