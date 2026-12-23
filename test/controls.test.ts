import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { copyText, replay } from "../components/site/controls"

// The two controls whose result the walk checks in a browser, pinned here too: a mutation that stops a picture
// from playing again, or reports "Copied" for a refused clipboard, must fail `pnpm test`.
describe("the replay of a picture's flow", () => {
  it("drops the animation of each flow line, reads the layout once, and gives the stylesheet's animation back", () => {
    const seen: string[] = []
    const lines = [0, 1].map((i) => ({
      style: {
        set animation(v: string) {
          seen.push(`${i}:${v || "css"}`)
        },
        get animation() {
          return ""
        },
      },
      getBoundingClientRect: () => seen.push("layout"),
    }))
    replay({ querySelectorAll: (s: string) => (s === ".flow-line" ? lines : []) })
    expect(seen).toEqual(["0:none", "1:none", "layout", "0:css", "1:css"])
    expect(() => replay({ querySelectorAll: () => [] })).not.toThrow()
  })

  it("replays on the pointer, on focus in the section and on a scroll back into view, never under reduced motion", () => {
    const source = readFileSync("components/site/controls.tsx", "utf8")
    for (const part of ['"pointerenter"', '"focusin"', "IntersectionObserver", "(prefers-reduced-motion: reduce)"]) expect(source).toContain(part)
    expect(source).not.toMatch(/PauseButton|setPaused|aria-pressed/)
  })
})

describe("the copy control", () => {
  it("copies the block without its $ prompts and says done", async () => {
    let written = ""
    const result = await copyText({ writeText: async (text: string) => void (written = text) }, "$ git clone x\n$ cd x && make gate")
    expect(result).toBe("done")
    expect(written).toBe("git clone x\ncd x && make gate")
  })

  it("says failed, never done, when the clipboard is refused or missing", async () => {
    expect(await copyText({ writeText: () => Promise.reject(new Error("NotAllowedError")) }, "x")).toBe("failed")
    expect(await copyText(undefined, "x")).toBe("failed")
  })
})
