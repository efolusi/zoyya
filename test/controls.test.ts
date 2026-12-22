import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { copyText, setPaused } from "../components/site/controls"

// The two controls whose result the walk checks in a browser, pinned here too: a mutation that stops a picture
// from pausing, or reports "Copied" for a refused clipboard, must fail `pnpm test`.
describe("the pause control", () => {
  it("marks the picture paused and playing again", () => {
    const classes = new Set<string>()
    const picture = { classList: { toggle: (name: string, force: boolean) => (force ? classes.add(name) : classes.delete(name)) } }
    setPaused(picture, true)
    expect(classes.has("paused")).toBe(true)
    setPaused(picture, false)
    expect(classes.has("paused")).toBe(false)
    expect(() => setPaused(null, true)).not.toThrow()
  })

  it("marks the picture it names, and keeps its name while aria-pressed says the state", () => {
    const source = readFileSync("components/site/controls.tsx", "utf8")
    expect(source).toContain("setPaused(document.getElementById(target), next)")
    expect(source).toMatch(/aria-pressed=\{paused\}[\s\S]*?<span className="lbl">\{label\}<\/span>/)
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
