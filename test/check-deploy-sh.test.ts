import { execFileSync, spawnSync } from "node:child_process"
import { mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { afterAll, beforeAll, describe, expect, it } from "vitest"

// The guard before a deploy (tools/check-deploy.sh, copied from the 2ndBrain kit), run on a small history of
// two tags: the cases of a deploy that must never go backwards.
const SCRIPT = resolve("tools/check-deploy.sh")
let dir = ""
let v1 = ""
let v2 = ""
const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, encoding: "utf8" }).trim()

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "zoyya-check-deploy-"))
  git("init", "-q")
  for (const tag of ["v1", "v2"]) {
    git("-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "--allow-empty", "-m", tag)
    git("tag", tag)
  }
  v1 = git("rev-parse", "v1")
  v2 = git("rev-parse", "v2")
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))

function run(args: string[], live?: string, env: Record<string, string> = {}) {
  const file = join(dir, "live.txt")
  rmSync(file, { force: true })
  if (live !== undefined) writeFileSync(file, live)
  const r = spawnSync("sh", [SCRIPT, args[0], "--live-file", file, ...args.slice(1)], { cwd: dir, encoding: "utf8", env: { ...process.env, GITHUB_ACTIONS: "true", GITHUB_EVENT_NAME: "push", ...env } })
  return { code: r.status, out: r.stdout + r.stderr }
}

describe("the guard before a deploy", () => {
  it("lets the first deploy through only when the run says nothing is live", () => {
    expect(run(["v1"], "none\n").code).toBe(0)
  })
  it("refuses when the live file is missing or empty: a failed read never opens the gate", () => {
    expect(run(["v2"]).code).toBe(1)
    expect(run(["v2"], "").code).toBe(1)
  })
  it("passes a newer tag and the same tag again", () => {
    expect(run(["v2"], v1).out).toContain("newer than the live commit")
    expect(run(["v2"], v2).out).toContain("a deploy run again")
  })
  it("refuses an older tag, also with --rollback from a tag push", () => {
    expect(run(["v1"], v2).code).toBe(1)
    expect(run(["v1", "--rollback"], v2).code).toBe(1)
  })
  it("allows a rollback started by hand", () => {
    const r = run(["v1", "--rollback"], v2, { GITHUB_EVENT_NAME: "workflow_dispatch" })
    expect([r.code, r.out]).toEqual([0, expect.stringContaining("a rollback from")])
  })
})
