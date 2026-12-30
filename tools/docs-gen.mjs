#!/usr/bin/env node
// Writes lib/docs/reference.json: the command reference of the docs, made from the command line's own
// catalogue (lib/docs/catalogue.json, the output of `zoyya schema -o json` of the release the site offers)
// and the Indonesian words of lib/docs/words.id.json. The command pages, the error index and the search
// list read only this file, and test/docs.test.ts fails when it differs from what this script makes now,
// so the pages cannot drift from the catalogue.
//
//   node tools/docs-gen.mjs            write lib/docs/reference.json
//
// To move to a new release: build the command line at its tag, run `zoyya schema -o json` into
// lib/docs/catalogue.json, run this script and fix what it names (a new English text needs its
// Indonesian words). Nothing is sent anywhere.
import { readFileSync, writeFileSync } from "node:fs"

const DASHES = /[\u2013\u2014]/

/** v0.4.0 against v0.5.0: negative, zero or positive. */
function compareVersions(a, b) {
  const pa = a.replace(/^v/, "").split(".").map(Number)
  const pb = b.replace(/^v/, "").split(".").map(Number)
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i]
  return 0
}

/** The error codes a command can answer, as its catalogue entry says: its admin mark, tier, approvals and release. */
/**
 * Examples of the catalogue that the command line itself refuses, each with the line the pages show instead.
 * v0.4.3 shows `--program Spotify` and `--via Chrome`, bare names, which the command line refuses on Linux (a program
 * is known by its full path). The command line's own example is fixed upstream; an entry goes once the catalogue of a release
 * the site offers no longer holds its line. test/examples.test.ts checks every example the site shows.
 */
export const EXAMPLE_FIXES = {
  "zoyya rule create --program Spotify --action deny": "zoyya rule create --program /usr/bin/curl --action deny",
  "zoyya connection capture start curl --via Chrome --dry-run": "zoyya connection capture start curl --via /opt/google/chrome/chrome --dry-run",
}

/**
 * The flags of a command that the command line takes but answers NOT_BUILT for in the release the site offers,
 * so their row on the command page carries a Coming soon mark. A key with "" is the whole flag; any other text
 * names the values that are not built. From v0.4.3: internal/cli/rules.go refuses --connection of rule create, and
 * comingSoon in internal/daemon/rules.go refuses --profile, --group, --direction incoming and --expires quit,
 * logout or restart of rule create and rule edit (test/cli-source.test.ts finds those refusals at the pinned
 * commit). An example that gives a whole flag of this list is left out: it would answer NOT_BUILT.
 */
const RULE_FIELDS_SOON = { profile: "", group: "", direction: "incoming", expires: "quit, logout, restart" }
export const FLAGS_SOON = {
  // internal/cli/connection.go refuses --denied, and zoyyad refuses --group country (internal/daemon/connection.go)
  "zoyya connection list": { group: "country", denied: "" },
  "zoyya rule create": { connection: "", ...RULE_FIELDS_SOON },
  "zoyya rule edit": RULE_FIELDS_SOON,
}

/** The key of the global flags in FLAG_NOTES, beside the paths of the commands. */
const GLOBAL = "global"

/**
 * A line under the catalogue's words for a flag whose words leave out what a person needs: the values it takes,
 * or what it does on Linux. From v0.4.3 (test/cli-source.test.ts finds each fact at the pinned commit):
 * - --group of connection list: the values internal/cli/connection.go takes, and the README's "counts the rows
 *   per group instead, the largest first";
 * - --identity: the two forms internal/rules/validate.go takes, and the note of internal/rules/check.go
 *   (NoteSignerNoMatch), which `zoyya rule check` and `zoyya rule show` print;
 * - --signed: internal/daemon/build.go, "Linux knows no program identifier and reads no code signature";
 * - the global --yes and --allow-dangerous (GLOBAL): what they do not do. internal/daemon/identity.go refuses a change
 *   that is for a person only when an AI agent may be the caller ("no flag lifts this stop"), and asks the person at
 *   the person check otherwise.
 */
const RULE_NOTES = {
  group: "The name of a rule group.",
  identity:
    "signer:NAME or sha256:HASH, the SHA-256 of the program's file. On Linux a signer: identity matches no program, because Linux has no common code signing; zoyya rule check and zoyya rule show say so.",
  signed: "Zoyya reads only what the system can tell about a program. On Linux it reads no code signature, so there no program counts as signed.",
}
export const FLAG_NOTES = {
  [GLOBAL]: {
    yes: "It passes on a yes that a person has already given. It does not open a change that is for a person only: for that, Zoyya asks the person for an admin's password or a typed code, whatever flags the command has.",
    "allow-dangerous": "Like --yes, it passes on a yes that a person has already given, and it does not open a change that is for a person only.",
  },
  "zoyya connection list": { group: "One of program, domain, server or country: it counts the rows per group instead, the largest first." },
  "zoyya rule create": RULE_NOTES,
  "zoyya rule edit": RULE_NOTES,
}
const usesSoonFlag = (path, example) => Object.entries(FLAGS_SOON[path] ?? {}).some(([name, values]) => values === "" && new RegExp(`--${name}\\b`).test(example))

/**
 * A command that needs admin rights is shown in its examples as it must be typed: with sudo in front, as the
 * page says ("Needs admin rights: put sudo in front.") and as the guides write it.
 */
const typed = (c, example) => (c.admin ? `sudo ${example}` : example)

/**
 * The site names other firewall products on the compare page only; the command line's README lists the import
 * formats by name, and the docs and home pages link there. So the reference shows the import --format text as
 * FORMAT_TEXT, and keeps an import example only when its --format word is one of SHOWN_FORMATS.
 */
export const FORMAT_TEXT = "zoyya, or a format of rules exported from other firewalls"
export const SHOWN_FORMATS = ["zoyya", "lsrules"]
const formatWord = (example) => /--format (\S+)/.exec(example)?.[1]
export const showsExample = (example) => !example.startsWith("zoyya import ") || SHOWN_FORMATS.includes(formatWord(example) ?? "zoyya")

const APPROVAL = { person: "NEEDS_PERSON", protected: "PROTECTED_TARGET", dangerous: "CONFIRM_REQUIRED", safety: "SAFETY_SETTING" }

/**
 * The reference made from a catalogue and the Indonesian words. Throws on a missing Indonesian text, on a
 * dash in any text, and on a catalogue that is not a successful `zoyya schema` answer.
 */
export function generate(catalogue, words) {
  if (catalogue.ok !== true || catalogue.command !== "schema") throw new Error("the catalogue is not the answer of zoyya schema -o json")
  const data = catalogue.data
  const release = `v${catalogue.meta.version}`
  if (!/^v\d+\.\d+\.\d+$/.test(release)) throw new Error(`the catalogue names no release version: ${catalogue.meta.version}`)
  const missing = []
  const both = (text) => {
    const en = text
    if (DASHES.test(en)) throw new Error(`a dash in the catalogue text: ${en}`)
    const id = words[en]
    if (id === undefined) missing.push(en)
    else if (DASHES.test(id)) throw new Error(`a dash in the Indonesian text: ${id}`)
    return { en, id: id ?? "" }
  }
  const flag = (f, path) => {
    const row = { name: f.name, shorthand: f.shorthand ?? "", type: f.type, usage: both(path === "zoyya import" && f.name === "format" ? FORMAT_TEXT : f.usage) }
    const note = FLAG_NOTES[path]?.[f.name]
    const soon = FLAGS_SOON[path]?.[f.name]
    return { ...row, ...(note === undefined ? {} : { note: both(note) }), ...(soon === undefined ? {} : { soon }) }
  }
  const codes = new Set(data.error_codes.map((e) => e.code))
  const commands = data.commands
    .filter((c) => c.runnable)
    .map((c) => {
      const words = c.path.split(" ").slice(1)
      const soon = compareVersions(c.release, release) > 0
      const errors = ["USAGE"]
      if (c.admin) errors.push("ADMIN_REQUIRED")
      if (c.tier === "person") errors.push("NEEDS_PERSON")
      for (const x of c.confirm) errors.push(APPROVAL[x.tier] ?? "")
      if (soon) errors.push("NOT_BUILT")
      const unique = [...new Set(errors)]
      for (const code of unique) if (!codes.has(code)) throw new Error(`${c.path}: no error code for "${code}" in the catalogue`)
      return {
        path: c.path,
        slug: words.join("-"),
        group: words[0],
        usage: c.usage,
        short: both(c.short),
        examples: c.example
          ? c.example
              .split("\n")
              .filter(Boolean)
              .filter(showsExample)
              .filter((e) => !usesSoonFlag(c.path, e))
              .map((e) => typed(c, EXAMPLE_FIXES[e] ?? e))
          : [],
        flags: c.flags.map((f) => flag(f, c.path)),
        tier: c.tier,
        admin: c.admin,
        release: c.release,
        soon,
        confirm: c.confirm.map((x) => ({ tier: x.tier, flag: x.flag, when: both(x.when) })),
        errors: unique,
      }
    })
  for (const [list, table] of [["FLAGS_SOON", FLAGS_SOON], ["FLAG_NOTES", FLAG_NOTES]]) {
    for (const [path, flags] of Object.entries(table)) {
      const known = path === GLOBAL ? data.global_flags : commands.find((x) => x.path === path)?.flags
      for (const name of Object.keys(flags)) if (!known?.some((f) => f.name === name)) throw new Error(`${list} names --${name} of ${path}, which the catalogue does not have`)
    }
  }
  const reference = {
    name: data.name,
    release,
    contract: data.contract,
    globalFlags: data.global_flags.map((f) => flag(f, GLOBAL)),
    envelope: Object.entries(data.envelope).map(([key, meaning]) => ({ key, meaning: both(meaning) })),
    exits: Object.entries(data.exit_codes).map(([code, meaning]) => ({ code: Number(code), meaning: both(meaning) })),
    errors: data.error_codes.map((e) => ({ code: e.code, exit: e.exit })),
    commands,
  }
  if (missing.length) throw new Error(`lib/docs/words.id.json has no Indonesian text for:\n${missing.join("\n")}`)
  const used = new Set()
  JSON.stringify(reference, (k, v) => (k === "en" ? (used.add(v), v) : v))
  const unused = Object.keys(words).filter((en) => !used.has(en))
  if (unused.length) throw new Error(`lib/docs/words.id.json has texts the catalogue no longer has:\n${unused.join("\n")}`)
  return reference
}

/** The file as this script writes it. */
export function serialise(reference) {
  return `${JSON.stringify(reference, null, 2)}\n`
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const read = (path) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"))
  const out = serialise(generate(read("lib/docs/catalogue.json"), read("lib/docs/words.id.json")))
  writeFileSync(new URL("../lib/docs/reference.json", import.meta.url), out)
  console.log("wrote lib/docs/reference.json")
}
