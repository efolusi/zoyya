import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import PIN from "../cli-version.json"
import { EXIT_ROWS, FIRST_STEPS, TODAY } from "../components/site/pages/docs"
import { TIERS } from "../components/site/pages/security"
import { SOON } from "../components/site/parts"
import { RELEASE_TAG } from "../lib/addresses"
import { CLI, commandOf, HELP_SOON, type HelpLine, homeHelp, isBuilt, OUTPUT } from "../lib/cli/table"
import { GUIDES } from "../lib/docs/guides"
import { decode, elementsWith, SITE, textOf } from "./site"

/**
 * The site against the command line it describes (sgnd/zoyya at the commit cli-version.json pins, read into
 * lib/cli/command-table.json by tools/cli-table.mjs). A command or a flag the site names that the command
 * line does not have fails here; so does a command shown as working that is not built, or one labelled
 * Coming soon that is built (the label must move when the command ships); so does a sample output that is
 * not the command line's own. When the pin moves, these tests name what the pages must change.
 */

const TOP = [...new Set(CLI.commands.map((c) => c.command.split(" ")[0]))]
const FLAGS = new Set([...CLI.globalFlags, ...CLI.commands.flatMap((c) => c.flags)])
// Names of things that start like a command but are prose: "the zoyya rule file", "the zoyya audit record".
const PROSE = /^(rule file|audit record)\b/
// Flags of the other tools the download and home pages run: sha256sum and gh attestation verify to check a package,
// git clone to get the source of the release.
const OTHER_TOOLS = ["ignore-missing", "repo", "signer-workflow", "branch"]
const flagsOf = (command: string) => new Set([...CLI.globalFlags, ...(CLI.commands.find((c) => c.command === command)?.flags ?? [])])

describe("the pin", () => {
  it("is one commit of sgnd/zoyya, the one the table was read from and CI checks out", () => {
    expect(PIN.repository).toBe("sgnd/zoyya")
    expect(PIN.commit).toMatch(/^[0-9a-f]{40}$/)
    expect(CLI.commit).toBe(PIN.commit)
    expect(CLI.repository).toBe(PIN.repository)
    expect(readFileSync(".github/workflows/ci.yml", "utf8")).toContain(`ref: ${PIN.commit}`)
  })

  it("has a table that holds commands, the built ones among them", () => {
    expect(CLI.commands.length).toBeGreaterThan(20)
    for (const name of CLI.built) expect(CLI.commands.map((c) => c.command)).toContain(name)
  })
})

describe("every command and flag a page names", () => {
  it.each(SITE.map((p) => [p.path, p] as const))("exists in the command table (%s)", (_path, p) => {
    const text = textOf(p.html)
    // `zoyya <command> ...`, where the first word is a top-level command: the rest must be a command of the table.
    for (const m of text.matchAll(/\bzoyya ((?:[a-z][a-z-]*)(?: [a-z][a-z-]*){0,3})/g)) {
      const words = m[1].split(" ")
      if (!TOP.includes(words[0]) || PROSE.test(m[1])) continue
      expect(commandOf(m[1]), `${p.path}: "zoyya ${m[1]}"`).toBeDefined()
    }
    // Every --flag on the page is a flag of the command line.
    for (const m of text.matchAll(/(?<![\w-])--([a-z][a-z-]+)/g)) {
      if ((p.page === "download" || p.page === "home") && OTHER_TOOLS.includes(m[1])) continue
      expect(FLAGS.has(m[1]), `${p.path}: --${m[1]}`).toBe(true)
    }
  })

  it.each(SITE.map((p) => [p.path, p] as const))("is given with flags of its own command in a command line (%s)", (_path, p) => {
    for (const block of elementsWith(p.html, "id").filter((e) => e.tag === "pre" || e.tag === "span")) {
      for (const line of textOf(block.inner).split("\n")) {
        const m = /^\$?\s*zoyya (.+)$/.exec(line.trim())
        if (!m) continue
        const command = commandOf(m[1])
        if (!command) continue
        for (const flag of m[1].matchAll(/(?<![\w-])--([a-z][a-z-]+)/g)) expect(flagsOf(command).has(flag[1]), `${p.path}: ${line}`).toBe(true)
      }
    }
  })

  it.each(SITE.map((p) => [p.path, p] as const))("is shown as working only when it is built, and as Coming soon only when it is not (%s)", (_path, p) => {
    for (const el of elementsWith(p.html, "data-cmd")) {
      const state = /data-state="(ready|soon)"/.exec(el.open)?.[1]
      expect(CLI.commands.map((c) => c.command), `${p.path}: data-cmd ${el.value}`).toContain(el.value)
      expect(state, `${p.path}: ${el.value} has no state`).toBeDefined()
      expect(isBuilt(el.value), `${p.path}: ${el.value} is shown as ${state}`).toBe(state === "ready")
    }
  })
})

describe("the samples of the command line's output", () => {
  it("are the command line's own words, on every page that shows one", () => {
    let seen = 0
    for (const p of SITE) {
      for (const el of elementsWith(p.html, "data-output")) {
        expect(Object.keys(OUTPUT), `${p.path}: ${el.value}`).toContain(el.value)
        expect(decode(el.inner.replace(/<[^>]+>/g, "")), `${p.path}: ${el.value}`).toBe(OUTPUT[el.value as keyof typeof OUTPUT])
        seen++
      }
    }
    expect(seen).toBeGreaterThanOrEqual(4)
  })

  it("start the home page's help with the real lines, and list under Start here only built commands", () => {
    const help = homeHelp()
    const soon = HELP_SOON
    const real = CLI.help.split("\n")
    for (const line of help.filter((l) => l.kind === "text")) expect(real, line.text).toContain(line.text)
    const heads = help.map((l, i) => [l, i] as const).filter(([l]) => l.kind === "head")
    const block = (head: string) => {
      const n = heads.findIndex(([l]) => l.text === head)
      return n === -1 ? [] : help.slice(heads[n][1] + 1, heads[n + 1]?.[1]).filter((l) => l.text.trim())
    }
    const commandsIn = (head: string) => block(head).map((l) => commandOf(l.text.trim().split(/\s{2,}/)[0]) ?? l.text.trim())
    expect(heads[0][0].text).toBe("Start here:")
    for (const [l] of heads) expect(["Start here:", `${soon}:`, "Zoyya's own:", `Zoyya's own, ${soon}:`]).toContain(l.text)
    for (const c of commandsIn("Start here:")) expect(isBuilt(c), `Start here: ${c}`).toBe(true)
    for (const c of commandsIn(`${soon}:`)) expect(isBuilt(c), `${soon}: ${c}`).toBe(false)
    // "Zoyya's own": a group with a built command stays under the plain heading, one with none under Coming soon.
    const noun = (l: HelpLine) => l.text.trim().split(/\s+/)[0]
    for (const line of block("Zoyya's own:")) expect(CLI.built.some((b) => b.split(" ")[0] === noun(line)), `Zoyya's own: ${noun(line)}`).toBe(true)
    for (const line of block(`Zoyya's own, ${soon}:`)) {
      expect(CLI.built.some((b) => b.split(" ")[0] === noun(line)), `Zoyya's own, Coming soon: ${noun(line)}`).toBe(false)
    }
    // Nothing of the real "Zoyya's own" group is lost: each of its lines is under one of the two headings.
    const real0 = real.indexOf("Zoyya's own:")
    expect(real0, "the help has a Zoyya's own group").toBeGreaterThan(-1)
    const ownReal = real.slice(real0 + 1, real.findIndex((l, i) => i > real0 && l.trim() === ""))
    expect([...block("Zoyya's own:"), ...block(`Zoyya's own, ${soon}:`)].map((l) => l.text).sort()).toEqual(ownReal.sort())
    // Nothing of the five first commands is lost: built or Coming soon, every one is listed.
    expect([...commandsIn("Start here:"), ...commandsIn(`${soon}:`)].sort()).toEqual(FIRST_STEPS.map(([c]) => commandOf(c)).sort())
  })

  it("show the help on the home page as homeHelp gives it", () => {
    for (const lang of ["en", "id"] as const) {
      const home = SITE.find((p) => p.lang === lang && p.page === "home")!
      const shown = textOf(elementsWith(home.html, "data-help")[0].inner)
      for (const line of homeHelp()) expect(shown).toContain(line.text)
    }
  })

  it("keep program output in the program's English on the Indonesian pages too", () => {
    // Seen 2026-12-29 on /id: the help box was English with one translated heading, "Zoyya's own, Segera hadir:".
    // /id/docs shows `zoyya config set mode` with the program's own "Coming soon"; the help box does the same.
    expect(OUTPUT["zoyya config set mode"]).toContain(`(${HELP_SOON};`)
    for (const p of SITE.filter((q) => q.lang === "id")) {
      for (const el of [...elementsWith(p.html, "data-help"), ...elementsWith(p.html, "data-output")]) {
        const shown = textOf(el.inner)
        expect(shown, `${p.path}: ${el.value}`).not.toContain(SOON.id)
      }
    }
    const id = textOf(elementsWith(SITE.find((p) => p.lang === "id" && p.page === "home")!.html, "data-help")[0].inner)
    expect(id).toContain(`Zoyya's own, ${HELP_SOON}:`)
  })

  it("print the version of the release the site offers, as the release prints it", () => {
    // Seen 2026-12-29: the box "zoyya version, piped" showed "version":"dev", the version of a plain build.
    const sample = JSON.parse(OUTPUT["zoyya version, piped"]) as { data: { version: string }; meta: { version: string } }
    expect(sample.data.version).toBe(RELEASE_TAG.slice(1))
    expect(sample.meta.version).toBe(RELEASE_TAG.slice(1))
  })
})

describe("the rule file and the modes", () => {
  const home = SITE.find((p) => p.lang === "en" && p.page === "home")!
  const modes = OUTPUT["zoyya config set mode"]
    .split("\n")
    .slice(1, -1)
    .map((line) => line.trim().split(/\s+/)[0])

  it("uses only keys and actions of rules.toml, and a mode the command line has", () => {
    const file = textOf(elementsWith(home.html, "data-rules")[0].inner)
    for (const m of file.matchAll(/^(\w+) = (.+)$/gm)) {
      expect(CLI.ruleKeys, m[1]).toContain(m[1])
      if (m[1] === "action") expect(CLI.ruleActions).toContain(JSON.parse(m[2]))
      if (m[1] === "mode") expect(modes).toContain(JSON.parse(m[2]))
    }
  })

  it("lists the four modes of `zoyya config set mode`, in its order", () => {
    expect(elementsWith(home.html, "data-mode").map((e) => e.value)).toEqual(modes)
  })

  it("counts the modes as the command line has them, wherever a page or a guide counts them", () => {
    // Seen 2026-12-29: the docs card and the guide's description said "the three modes", the guide and the home page showed four.
    const NUMBERS: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, dua: 2, tiga: 3, empat: 4, lima: 5, enam: 6 }
    const guides = GUIDES.flatMap((g) => [g.title, g.description, ...g.blocks.flatMap((b) => (b.kind === "h" || b.kind === "p" ? [b.text] : b.kind === "list" ? b.items : []))])
    const texts = [...SITE.map((p) => decode(p.html)), ...guides.flatMap((w) => [w.en, w.id])]
    const counts = texts.flatMap((text) => [...text.matchAll(/\b(two|three|four|five|six) modes\b|\b(?:ke)?(dua|tiga|empat|lima|enam) mode/gi)].map((m) => m[0]))
    expect(counts.length).toBeGreaterThan(1)
    for (const said of counts) expect(NUMBERS[/(two|three|four|five|six|dua|tiga|empat|lima|enam)/i.exec(said)![1].toLowerCase()], said).toBe(modes.length)
  })

  it("names on the docs page only keys and actions of a rule", () => {
    const docs = textOf(SITE.find((p) => p.lang === "en" && p.page === "docs")!.html)
    const match = /Match on ([^\n]+)/.exec(docs)?.[1] ?? ""
    for (const key of match.replace(" and ", ", ").split(", ")) expect(CLI.ruleKeys, key).toContain(key)
    const actions = /One action: ([^\n]+)/.exec(docs)?.[1] ?? ""
    expect(actions.replace(" or ", ", ").split(", ")).toEqual(CLI.ruleActions)
  })
})

describe("the exit codes and the safety tiers", () => {
  it("give each error code the exit number of the command line's catalog", () => {
    for (const [exit, , , codes] of EXIT_ROWS) for (const code of codes) expect(CLI.exits[code as keyof typeof CLI.exits], code).toBe(exit)
  })

  it("print the tier sentences of the command line, word for word, in English", () => {
    expect(TIERS.map(([, name]) => name)).toEqual(Object.keys(CLI.tiers))
    for (const [, name, en] of TIERS) expect(en).toBe(CLI.tiers[name])
  })

  it("take the five first commands from Start here of zoyya --help, word for word and in its order", () => {
    const lines = CLI.help.split("\n")
    const start = lines.indexOf("Start here:") + 1
    const end = lines.findIndex((line, i) => i >= start && line.trim() === "")
    expect(FIRST_STEPS.map(([c]) => c)).toEqual(lines.slice(start, end).map((line) => line.trim()))
  })

  it("name on the docs page, under what zoyya does today, only built commands", () => {
    for (const [command] of TODAY) if (command !== "zoyya") expect(isBuilt(commandOf(command) ?? ""), command).toBe(true)
  })

  it("show each of the five first commands as built or Coming soon by the table", () => {
    const docs = SITE.find((p) => p.lang === "en" && p.page === "docs")!
    // The five come first on the page; the commands of "What zoyya does today" follow them.
    const shown = elementsWith(docs.html, "data-cmd").map((e) => e.value).slice(0, FIRST_STEPS.length)
    expect(shown).toEqual(FIRST_STEPS.map(([c]) => commandOf(c)))
  })
})
