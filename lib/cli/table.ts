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
  const words = typed.replace(/^(sudo\s+)?zoyya\s+/, "").split(/\s+/).filter((w) => !w.startsWith("-"))
  for (let n = words.length; n > 0; n--) {
    const name = words.slice(0, n).join(" ")
    if (CLI.commands.some((c) => c.command === name)) return name
  }
  return undefined
}

/** The sample outputs of the pages, exactly as the command line printed them. */
export const OUTPUT = CLI.outputs

export type HelpLine = { kind: "head" | "text"; text: string }

/** The heading word of the help box for a part not built yet: the program's own English, on both languages. */
export const HELP_SOON = "Coming soon"

/**
 * The help of `zoyya --help`, as the home page shows it: the real lines, regrouped so that "Start here"
 * holds only the commands that are built and the others of that list come under the Coming soon heading,
 * and the group "Zoyya's own" is split the same way: a line whose noun has a built command stays under its
 * heading, the rest come under "Zoyya's own, Coming soon". A heading with no line under it is left out. The
 * two Coming soon headings are the site's; every other line is a line of the real help. The box is program
 * output, so it stays in the program's English on both languages, with the words the program itself uses
 * for a part not built yet ("Coming soon", as `zoyya config set mode` prints it).
 */
export function homeHelp(): HelpLine[] {
  const soon = HELP_SOON
  const lines = CLI.help.split("\n")
  const out: HelpLine[] = []
  const at = (title: string) => {
    const n = lines.indexOf(title)
    if (n === -1) throw new Error(`the help of the pinned command line has no line "${title}"`)
    return n
  }
  const group = (title: string) => {
    const start = at(title) + 1
    const end = lines.findIndex((line, i) => i >= start && line.trim() === "")
    return lines.slice(start, end === -1 ? undefined : end)
  }
  const text = (line: string) => ({ kind: "text" as const, text: line })
  const block = (head: string, body: string[]) => (body.length ? [{ kind: "head" as const, text: head }, ...body.map(text)] : [])
  out.push(...lines.slice(0, at("Start here:")).map(text))
  const start = group("Start here:")
  const ready = start.filter((line) => isBuilt(commandOf(line.trim()) ?? ""))
  out.push(...block("Start here:", ready), ...block(`${soon}:`, start.filter((line) => !ready.includes(line))))
  const own = group("Zoyya's own:")
  const nounBuilt = (line: string) => CLI.built.some((b) => b.split(" ")[0] === line.trim().split(/\s+/)[0])
  out.push(text(""), ...block("Zoyya's own:", own.filter(nounBuilt)), ...block(`Zoyya's own, ${soon}:`, own.filter((l) => !nounBuilt(l))))
  return out
}
