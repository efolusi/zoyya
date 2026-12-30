import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import PIN from "../cli-version.json"
import { CLI } from "../lib/cli/table"
import { TESTED_KERNELS } from "../lib/install"
import { FLAG_NOTES, FLAGS_SOON } from "../tools/docs-gen.mjs"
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

  it("refuses as not built the flags the command pages mark Coming soon", () => {
    // tools/docs-gen.mjs, FLAGS_SOON: --connection in the command line, the rule fields in zoyyad's comingSoon
    expect(source("internal/cli/rules.go")).toContain('"--connection: Coming soon"')
    const daemon = source("internal/daemon/rules.go")
    const soon = /func comingSoon\([\s\S]*?\n\}/.exec(daemon)?.[0] ?? ""
    expect(soon).toContain('[]string{"profile", "group"}')
    expect(soon).toContain('fields["direction"] == "incoming"')
    expect(soon).toContain('case "quit", "logout", "restart":')
    const fields = { profile: "", group: "", direction: "incoming", expires: "quit, logout, restart" }
    // connection list: the command line refuses --denied, zoyyad refuses --group country
    expect(source("internal/cli/connection.go")).toContain('"--denied: Coming soon"')
    expect(source("internal/daemon/connection.go")).toContain('"--group country: Coming soon"')
    expect(FLAGS_SOON).toEqual({
      "zoyya connection list": { group: "country", denied: "" },
      "zoyya rule create": { connection: "", ...fields },
      "zoyya rule edit": fields,
    })
  })

  it("has the facts behind the lines under a flag's words", () => {
    const words = (file: string) => source(file).replace(/\n\s*\/\/\s*/g, " ").replace(/\s+/g, " ")
    // --group of connection list: the values it takes, and what it does with them
    expect(source("internal/cli/connection.go")).toContain('case "", "program", "domain", "server", "country":')
    expect(words("README.md")).toContain("`--group program`, `domain` or `server` counts the rows per group instead, the largest first")
    // --identity: its two forms, and the note of rule check and rule show on Linux
    expect(source("internal/rules/validate.go")).toContain("must be signer:<name> or sha256:<64 hex digits>")
    expect(words("internal/rules/check.go")).toContain('"it is pinned to a signer, and Linux has no common code signing, so it matches no program here"')
    expect(source("internal/daemon/rules.go")).toContain("rules.Check(rules.Set{Rules: []rules.Rule{ref.Rule}}")
    // --signed: what the platform layer tells on Linux
    expect(words("internal/daemon/build.go")).toContain("Linux knows no program identifier and reads no code signature, so every program and parent has NoID and SignatureNone")
    // --yes and --allow-dangerous: a change for a person only asks the person, whatever flags the request has
    const identity = source("internal/daemon/identity.go")
    expect(identity).toContain("case t == tier.TierPerson && !mayAskPerson(id.Caller):")
    expect(identity).toContain("in their own terminal; no flag lifts this stop")
    expect(identity).toMatch(/case t == tier\.TierPerson:\n\s*return s\.confirmPerson\(/)
    expect(source("internal/cli/help.go")).toContain('b.WriteString("needs `" + c.Flag + "` after a person\'s yes.")')
    expect(FLAG_NOTES["zoyya rule create"]).toBe(FLAG_NOTES["zoyya rule edit"])
  })

  it("stamps the version into a release as tools/cli-table.mjs stamps it into the samples", () => {
    // The release workflow builds the packages with packaging/build.sh, the tag without its v as the version.
    expect(source(".github/workflows/release.yml")).toContain('packaging/build.sh "${TAG#v}" dist')
    expect(source("packaging/build.sh")).toContain('-X main.version=$version')
    expect(source("cmd/zoyya/main.go")).toContain('var version = "dev"')
    expect(readFileSync("tools/cli-table.mjs", "utf8")).toContain("`-X main.version=${offered}`")
  })

  it("is tested on the kernels the site names, as the README of the release says", () => {
    const list = `${TESTED_KERNELS.slice(0, -1).join(", ")} and ${TESTED_KERNELS.at(-1)}`
    expect(source("README.md")).toContain(`It is tested on Linux ${list}.`)
    const matrix = [...source(".github/workflows/ci.yml").matchAll(/^\s*- series: "([\d.]+)"$/gm)].map((m) => m[1])
    expect(matrix).toEqual([...TESTED_KERNELS])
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
