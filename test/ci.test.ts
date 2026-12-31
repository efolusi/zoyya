import { existsSync, readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import PIN from "../cli-version.json"
import { CI_WORKFLOW, haveCli, mustHaveCli } from "./cli-checkout"

// CI checks the command line out at the commit cli-version.json pins, so the tests that read its Go
// source run on every pull request and a change in the command line is seen. The step must name the full
// commit, and that commit must be the pinned one.
const ci = readFileSync(".github/workflows/ci.yml", "utf8")
const deploy = readFileSync(".github/workflows/deploy.yml", "utf8")

/** Each step of the job starts with six spaces and a dash. */
const stepsOf = (workflow: string) => workflow.split(/\n(?= {6}- )/)
const steps = stepsOf(ci)
const checkout = steps.find((step) => /repository:\s*sgnd\/zoyya\b/.test(step)) ?? ""
const testStep = steps.find((step) => /run:\s*pnpm test\b/.test(step)) ?? ""

describe("the CI step that checks out the command line", () => {
  it("checks that the site offers the newest release of the command line, and pins the commit of its tag", () => {
    const step = steps.find((s) => /name: Check the offered release is the newest$/m.test(s)) ?? ""
    expect(step).toContain("gh release view -R sgnd/zoyya --json tagName -q .tagName")
    expect(step).toContain("RELEASE_TAG")
    expect(step).toContain('require("./cli-version.json").commit')
    expect(steps.indexOf(step)).toBeLessThan(steps.indexOf(testStep))
  })

  it("checks out sgnd/zoyya at the full commit cli-version.json pins", () => {
    expect(checkout, "no checkout step of sgnd/zoyya in ci.yml").not.toBe("")
    const ref = /ref:\s*([0-9a-f]{40})\s*$/m.exec(checkout)?.[1]
    expect(ref, "ref must be a full 40-character commit").toBeDefined()
    expect(PIN.repository).toBe("sgnd/zoyya")
    expect(ref).toBe(PIN.commit)
  })

  it("pins every action by its commit and keeps no credentials in the checkout", () => {
    expect(checkout).toMatch(/uses:\s*actions\/checkout@[0-9a-f]{40}\s+# v\d/)
    expect(checkout).toMatch(/persist-credentials:\s*false/)
    for (const workflow of [ci, deploy]) {
      for (const step of stepsOf(workflow).filter((s) => /uses:/.test(s))) {
        expect(step).toMatch(/uses:\s*[\w./-]+@[0-9a-f]{40}\b/)
      }
    }
  })

  it("points ZOYYA_CLI_DIR of `pnpm test` at that checkout, before the tests run", () => {
    const path = /path:\s*(\S+)/.exec(checkout)?.[1]
    expect(path, "the checkout needs a path").toBeDefined()
    expect(testStep).toMatch(new RegExp(`ZOYYA_CLI_DIR:\\s*\\$\\{\\{ github\\.workspace \\}\\}/${path}\\s*$`, "m"))
    expect(steps.indexOf(checkout)).toBeLessThan(steps.indexOf(testStep))
  })

  it("keeps the checkout out of the tests, the linter, the type check and git", () => {
    const path = /path:\s*(\S+)/.exec(checkout)?.[1]
    expect(readFileSync("vitest.config.ts", "utf8")).toContain(`"${path}/**"`)
    expect(readFileSync("eslint.config.js", "utf8")).toContain(`"${path}/**"`)
    expect(JSON.parse(readFileSync("tsconfig.json", "utf8")).exclude).toContain(path)
    expect(readFileSync(".gitignore", "utf8")).toMatch(new RegExp(`^${path}/$`, "m"))
  })
})

describe("the guard that demands the checkout", () => {
  it("fires only in the workflow that has the checkout: CI_WORKFLOW is the name of ci.yml", () => {
    expect(/^name:\s*(.+?)\s*$/m.exec(ci)?.[1]).toBe(CI_WORKFLOW)
    // The Deploy workflow runs `pnpm test` with no checkout; its name must not be the guard's.
    expect(/^name:\s*(.+?)\s*$/m.exec(deploy)?.[1]).not.toBe(CI_WORKFLOW)
    expect(deploy).not.toMatch(/repository:\s*sgnd\/zoyya/)
  })

  it("has the command line checked out when it is the CI workflow, so the source tests do not skip", () => {
    if (mustHaveCli) expect(haveCli, `ZOYYA_CLI_DIR=${process.env.ZOYYA_CLI_DIR}`).toBe(true)
    else expect(true).toBe(true)
  })
})

describe("the workflows", () => {
  it("deploy only from a v* tag on main, in the Worker's own repository, behind the production environment", () => {
    expect(deploy).toMatch(/on:\s*\n\s*push:\s*\n\s*tags:\s*\['v\*'\]\s*\n\s*workflow_dispatch:/)
    expect(deploy).not.toMatch(/pull_request/)
    expect(deploy).toContain("github.repository == 'efolusi/zoyya'")
    expect(deploy).toContain("environment: production")
    expect(deploy).toContain("group: zoyya-deploy")
  })

  it("refuse a tag older than the live release before the deploy; a rollback only by hand (tools/check-deploy.sh)", () => {
    const all = stepsOf(deploy)
    const step = all.find((s) => /name: No deploy backwards$/m.test(s)) ?? ""
    expect(step, "no guard step").not.toBe("")
    expect(all.indexOf(step)).toBeLessThan(all.findIndex((s) => /opennextjs-cloudflare build/.test(s)))
    expect(deploy).toMatch(/fetch-depth: 0/)
    expect(step).toContain("https://zoyya.efolusi.com/healthz")
    expect(step).toContain('sh tools/check-deploy.sh "$TAG" --live-file live.txt "$@"')
    expect(step).toContain("github.event_name == 'workflow_dispatch' && inputs.rollback || false")
    expect(step).toContain("github.event_name == 'workflow_dispatch' && inputs.nothing_live")
  })

  it("check after a deploy that each page is the new page, with the page cache rule (test/check-deploy.test.ts)", () => {
    const step = stepsOf(deploy).find((s) => /name: Check that the new pages are served$/m.test(s)) ?? ""
    expect(step, "no check step after the deploy").not.toBe("")
    expect(stepsOf(deploy).indexOf(step)).toBeGreaterThan(stepsOf(deploy).findIndex((s) => /opennextjs-cloudflare deploy/.test(s)))
    expect(step).toMatch(/run: node tools\/check-deploy\.mjs https:\/\/zoyya\.efolusi\.com "\$GITHUB_SHA"\s*$/)
  })

  it("run the checks of the site, on a GitHub-hosted runner", () => {
    for (const command of ["pnpm test", "pnpm lint", "pnpm run build", "pnpm run check:build"]) expect(ci).toContain(`- run: ${command}`)
    // The check of the built pages reads the build, so it comes after it.
    expect(ci.indexOf("- run: pnpm run check:build")).toBeGreaterThan(ci.indexOf("- run: pnpm run build\n"))
    // The built Worker is asked what an agent asks, after its build.
    expect(ci.indexOf("node tools/check-agents.mjs http://localhost:8787")).toBeGreaterThan(ci.indexOf("- run: pnpm exec opennextjs-cloudflare build"))
    expect(ci).toContain("runs-on: ubuntu-latest")
    expect(ci).toContain("group: zoyya-ci-")
  })

  it("check the Worker build the deploy makes, after it is built", () => {
    const build = ci.indexOf("- run: pnpm exec opennextjs-cloudflare build")
    expect(build).toBeGreaterThan(-1)
    const check = ci.indexOf("run: pnpm run check:build ||", build)
    expect(check).toBeGreaterThan(build)
    expect(ci.slice(check)).toMatch(/ZOYYA_BUILD_DIR: \.open-next/)
  })

  it("name only this product: nothing is left of the site they were copied from", () => {
    for (const file of [".github/workflows/ci.yml", ".github/workflows/deploy.yml", "wrangler.jsonc", "package.json"]) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(/kongkow|cuwan|cops/i)
    }
    expect(existsSync("public/sdk")).toBe(false)
  })
})
