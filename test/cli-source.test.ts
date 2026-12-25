import { execFileSync } from "node:child_process"
import { describe, expect, it } from "vitest"
import PIN from "../cli-version.json"
import { CLI } from "../lib/cli/table"
import { cliDir, haveCli, source } from "./cli-checkout"
import { CLAIMS } from "./claims"

// lib/cli/command-table.json against the source of the pinned commit. CI checks sgnd/zoyya out at that
// commit and sets ZOYYA_CLI_DIR (test/ci.test.ts keeps the two in step); on a machine with no checkout these
// are skipped. Nothing from the checkout is run: its files are read as text. A table that was not read again
// after the pin moved fails here; tools/cli-table.mjs writes it again.
const run = haveCli ? describe : describe.skip

run("the command table of the site, against the source of the pinned commit", () => {
  it("is the checkout of the pinned commit", () => {
    expect(execFileSync("git", ["-C", cliDir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim()).toBe(PIN.commit)
  })

  it("has every command of the command table, and no other", () => {
    const table = source("internal/cli/table.go")
    const rows = [...table.matchAll(/^\s*\{"([a-z][a-z ]*)", v\d{3},/gm)].map((m) => m[1])
    expect(CLI.commands.map((c) => c.command).sort()).toEqual(rows.sort())
  })

  it("marks as built exactly the commands that have a handler", () => {
    const handlers = /var handlers = map\[tier\.Key\]handler\{([\s\S]*?)\n\}/.exec(source("internal/cli/builtin.go"))?.[1] ?? ""
    const built = [...handlers.matchAll(/\{(?:Scope: "([a-z]+)", )?Verb: "([a-z]+)"\}/g)].map((m) => (m[1] ? `${m[1]} ${m[2]}` : m[2]))
    expect(CLI.built).toEqual(built)
  })

  it("has the five first commands and the groups of the help in the order of the source", () => {
    const table = source("internal/cli/table.go")
    const start = [...(/var startHere = \[\]string\{([\s\S]*?)\n\}/.exec(table)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1])
    const help = CLI.help.split("\n")
    const at = help.indexOf("Start here:")
    expect(help.slice(at + 1, at + 1 + start.length).map((l) => l.trim())).toEqual(start)
  })

  it("has the exit codes of the catalog, the tier sentences of the help and the keys and actions of a rule", () => {
    const codes = source("internal/out/codes.go")
    for (const [code] of Object.entries(CLI.exits)) expect(codes, code).toContain(`"${code}"`)
    const help = source("internal/cli/help.go")
    for (const sentence of Object.values(CLI.tiers)) expect(help).toContain(`"${sentence}"`)
    const doc = source("internal/rules/doc.go").replace(/\n\/\/\s*/g, " ")
    for (const key of CLI.ruleKeys.filter((k) => k !== "mode")) expect(doc, key).toMatch(new RegExp(`\\b${key}\\b`))
    expect(source("internal/rules/types.go")).toContain(`var actionNames = [...]string{"", ${CLI.ruleActions.map((a) => `"${a}"`).join(", ")}}`)
  })

  it.each(Object.entries(CLAIMS))("finds the words of the command line behind the claim: %s", (_claim, sources) => {
    for (const src of sources) expect(source(src.file).replace(/\s+/g, " "), `${src.file}: ${src.text}`).toContain(src.text)
  })

  it("has the sample outputs of the source's own words", () => {
    // A long meaning is split over Go string literals joined by +: read them as one string.
    const settings = (source("internal/config/settings.go") + source("internal/config/help.go")).replace(/" \+\s*"/g, "")
    for (const line of CLI.outputs["zoyya config set mode"].split("\n").slice(1, -1)) {
      // A mode not built yet ends with "Coming soon", which help.go adds to the meaning.
      const [, meaning, later] = /^\s*\S+\s+(.+?)( \(Coming soon; until then every connection passes\))?$/.exec(line) ?? []
      expect(settings, line).toContain(meaning)
      if (later) expect(settings, line).toContain('" (Coming soon; until then every connection passes)"')
    }
    expect(source("internal/cli/table.go").replace(/\s+/g, " ")).toContain('"": "A per-program firewall and network monitor"')
  })
})
