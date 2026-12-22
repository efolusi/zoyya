import TABLE from "./command-table.json"
import PIN from "@/cli-version.json"

/**
 * The command line the site describes: sgnd/zoyya at the commit cli-version.json pins. command-table.json is
 * read from that commit by tools/cli-table.mjs (the schema, the help, two sample outputs, which commands are
 * built, the exit codes, the keys and actions of a rule). Every command, flag and output the pages show comes
 * from here or is checked against it (test/cli-table.test.ts); CI checks the file against the source of the
 * pinned commit (test/cli-source.test.ts).
 */
export const CLI = TABLE
export const CLI_COMMIT = PIN.commit

/** Whether a command (`config set`, `rule create`) has code behind it at the pinned commit. */
export function isBuilt(command: string): boolean {
  return CLI.built.includes(command)
}

/** A command of the table by the words a person types, without the flags and the values after it. */
export function commandOf(typed: string): string | undefined {
  const words = typed.replace(/^zoyya\s+/, "").split(/\s+/).filter((w) => !w.startsWith("-"))
  for (let n = words.length; n > 0; n--) {
    const name = words.slice(0, n).join(" ")
    if (CLI.commands.some((c) => c.command === name)) return name
  }
  return undefined
}

/** The sample outputs of the pages, exactly as the command line printed them. */
export const OUTPUT = CLI.outputs

export type HelpLine = { kind: "head" | "text"; text: string }

/**
 * The help of `zoyya --help`, as the home page shows it: the real lines, regrouped so that "Start here"
 * holds only the commands that are built, the others of that list come under the Coming soon heading, and
 * the group "zoyya's own" (none of it built) says so on its heading. The headings are the site's words
 * (`soon` is the label in the language of the page); every other line is a line of the real help.
 */
export function homeHelp(soon: string): HelpLine[] {
  const lines = CLI.help.split("\n")
  const out: HelpLine[] = []
  const at = (title: string) => lines.indexOf(title)
  const group = (title: string) => {
    const start = at(title) + 1
    const end = lines.findIndex((line, i) => i >= start && line.trim() === "")
    return lines.slice(start, end === -1 ? undefined : end)
  }
  out.push(...lines.slice(0, at("Start here:")).map((text) => ({ kind: "text" as const, text })))
  const start = group("Start here:")
  const ready = start.filter((line) => isBuilt(commandOf(line.trim()) ?? ""))
  const later = start.filter((line) => !ready.includes(line))
  out.push({ kind: "head", text: "Start here:" }, ...ready.map((text) => ({ kind: "text" as const, text })))
  out.push({ kind: "head", text: `${soon}:` }, ...later.map((text) => ({ kind: "text" as const, text })))
  const own = group("zoyya's own:")
  out.push({ kind: "text", text: "" }, { kind: "head", text: `zoyya's own, ${soon}:` }, ...own.map((text) => ({ kind: "text" as const, text })))
  return out
}
