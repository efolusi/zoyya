#!/usr/bin/env node
// Writes lib/cli/command-table.json: the command table of the zoyya command line at the commit that
// cli-version.json pins, as the site reads it. Every command, flag and sample output the site shows is
// checked against this file (test/cli-table.test.ts), and in CI the file itself is checked against the
// source of that commit (test/cli-source.test.ts), so a stale file fails there.
//
//   node tools/cli-table.mjs <checkout of sgnd/zoyya at the pinned commit>
//
// It builds the command line with Go into a temporary folder, with the version of the release the site offers
// stamped in as the release workflow stamps it, and runs it: `zoyya schema -o json` for
// the commands and their flags, `zoyya --help -o text` for the help a terminal shows, and the two sample
// outputs the site prints. Which commands are built is read from internal/cli/builtin.go (the
// `handlers` map): every other command answers NOT_BUILT. Nothing is sent anywhere.
//
// To move the pin: check sgnd/zoyya out at the new commit, put the commit in cli-version.json and in
// the `ref:` of .github/workflows/ci.yml, run this script, then `pnpm test`: the tests name every
// command, flag or output on the site that the new table no longer has.
import { execFileSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

const dir = process.argv[2]
if (!dir) {
  console.error("usage: node tools/cli-table.mjs <checkout of sgnd/zoyya>")
  process.exit(2)
}
const pin = JSON.parse(readFileSync(new URL("../cli-version.json", import.meta.url), "utf8"))
const head = execFileSync("git", ["-C", dir, "rev-parse", "HEAD"], { encoding: "utf8" }).trim()
if (head !== pin.commit) {
  console.error(`the checkout is at ${head}, cli-version.json pins ${pin.commit}`)
  process.exit(1)
}

// The release the site offers (lib/addresses.ts, read as CI's check of the offered release reads it). The command
// line is built as packaging/build.sh builds a release, with that version stamped in, so a sample prints the
// version a person installs and not the "dev" of a plain build.
const offered = /^export const RELEASE_TAG = "v(\d+\.\d+\.\d+)"$/m.exec(readFileSync(new URL("../lib/addresses.ts", import.meta.url), "utf8"))?.[1]
if (!offered) {
  console.error("lib/addresses.ts names no RELEASE_TAG")
  process.exit(1)
}

const tmp = mkdtempSync(join(tmpdir(), "zoyya-cli-"))
try {
  const bin = join(tmp, "zoyya")
  execFileSync("go", ["build", "-mod=readonly", "-ldflags", `-X main.version=${offered}`, "-o", bin, "./cmd/zoyya"], { cwd: dir, stdio: "inherit" })
  const run = (...args) => execFileSync(bin, args, { encoding: "utf8", env: { PATH: process.env.PATH, HOME: tmp } })
  // What a person sees at a terminal: the text form, which `-o text` asks for when nothing is a terminal.
  const atTerminal = (...args) => run(...args, "-o", "text").trimEnd()

  const schema = JSON.parse(run("schema", "-o", "json")).data
  const builtin = readFileSync(join(dir, "internal/cli/builtin.go"), "utf8")
  const handlers = /var handlers = map\[tier\.Key\]handler\{([\s\S]*?)\n\}/.exec(builtin)?.[1] ?? ""
  const built = [...handlers.matchAll(/\{(?:Scope: "([a-z]+)", )?Verb: "([a-z]+)"\}/g)].map((m) => (m[1] ? `${m[1]} ${m[2]}` : m[2]))
  if (built.length === 0) throw new Error("no handler found in internal/cli/builtin.go")

  // The error codes and their exit numbers: the catalog of internal/out, the names of its constants.
  const codesGo = readFileSync(join(dir, "internal/out/codes.go"), "utf8")
  const outGo = readFileSync(join(dir, "internal/out/out.go"), "utf8")
  const exitNumber = Object.fromEntries([...outGo.matchAll(/^\s*(Exit[A-Za-z]+)\s*=\s*(\d+)/gm)].map((m) => [m[1], Number(m[2])]))
  const codeName = Object.fromEntries([...codesGo.matchAll(/^\s*([A-Za-z]+)\s+Code = "([A-Z_]+)"/gm)].map((m) => [m[1], m[2]]))
  const catalog = /var catalog = \[\]CodeInfo\{([\s\S]*?)\n\}/.exec(codesGo)?.[1] ?? ""
  const exits = Object.fromEntries(
    [...catalog.matchAll(/\{([A-Za-z]+), (Exit[A-Za-z]+)\}/g)].map((m) => {
      if (!codeName[m[1]] || exitNumber[m[2]] === undefined) throw new Error(`cannot read ${m[0]} in internal/out`)
      return [codeName[m[1]], exitNumber[m[2]]]
    }),
  )
  // The keys and actions of a rule in rules.toml: the package documentation and the action names of internal/rules.
  const rulesDoc = readFileSync(join(dir, "internal/rules/doc.go"), "utf8").replace(/\n\/\/\s*/g, " ")
  const ruleKeys = (/The keys of a rule are ([^.]+)\./.exec(rulesDoc)?.[1] ?? "").split(/,\s*(?:and\s+)?|\s+and\s+/).map((k) => k.trim()).filter(Boolean)
  const types = readFileSync(join(dir, "internal/rules/types.go"), "utf8")
  const ruleActions = [...(/var actionNames = \[\.\.\.\]string\{([^}]*)\}/.exec(types)?.[1] ?? "").matchAll(/"([a-z]+)"/g)].map((m) => m[1])
  // The sentence the help prints for each safety tier (internal/cli/help.go, tierSentence).
  const helpGo = readFileSync(join(dir, "internal/cli/help.go"), "utf8")
  const tiers = Object.fromEntries(
    [...(/var tierSentence = map\[tier\.Tier\]string\{([\s\S]*?)\n\}/.exec(helpGo)?.[1] ?? "").matchAll(/tier\.Tier([A-Za-z]+):\s*"([^"]+)"/g)].map((m) => [
      m[1].toLowerCase(),
      m[2],
    ]),
  )
  if (ruleKeys.length < 5 || ruleActions.length < 3 || Object.keys(exits).length < 10 || Object.keys(tiers).length < 6)
    throw new Error("the rule keys, actions, exit codes or tier sentences could not be read")

  const table = {
    repository: pin.repository,
    commit: pin.commit,
    // since v0.4.0 the schema is the full catalogue: a command has a `path` that starts with `zoyya`, a flag is an object
    globalFlags: schema.global_flags.map((f) => f.name),
    commands: schema.commands.map((c) => ({ command: c.path.replace(/^zoyya /, ""), flags: c.flags.map((f) => f.name), tier: c.tier, release: c.release })),
    built,
    exits,
    ruleKeys: ["mode", ...ruleKeys],
    ruleActions,
    tiers,
    help: atTerminal("--help"),
    outputs: {
      "zoyya config set mode": atTerminal("config", "set", "mode"),
      "zoyya version, piped": run("version").trimEnd(),
    },
  }
  for (const name of built) if (!table.commands.some((c) => c.command === name)) throw new Error(`built command ${name} is not in the schema`)
  writeFileSync(new URL("../lib/cli/command-table.json", import.meta.url), `${JSON.stringify(table, null, 2)}\n`)
  console.log(`lib/cli/command-table.json: ${table.commands.length} commands, ${built.length} built, at ${pin.commit.slice(0, 7)}`)
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
