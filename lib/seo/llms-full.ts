import { CONTACT_EMAIL, GH_CLI_URL, ISSUES_URL } from "../addresses"
import { ERROR_HELP } from "../docs/errors"
import { GUIDES, type Block } from "../docs/guides"
import { ADMIN_NOTE, APPROVAL, REF, TIER } from "../docs/site"
import { ATTEST_LINK, ATTEST_NOTE } from "../install"
import { llmsTxt } from "./llms"

/**
 * /llms-full.txt: llms.txt followed by the whole docs in English, in one file, so an agent can read every
 * guide, command and error code without following a link. Built from the same data as the docs pages (the
 * guides, the catalogue of the release, the error help), so it cannot say what the pages do not
 * (test/llms.test.ts).
 */
function flagLine(f: (typeof REF.globalFlags)[number] | (typeof REF.commands)[number]["flags"][number]): string {
  const soon = "soon" in f ? ` ${f.soon ? `${f.soon}: ` : ""}Coming soon.` : ""
  const note = "note" in f && f.note ? `. ${f.note.en}` : ""
  return `- \`--${f.name}\`${f.shorthand ? ` (\`-${f.shorthand}\`)` : ""} (${f.type}): ${f.usage.en}${note}${soon}`
}

function block(b: Block): string[] {
  switch (b.kind) {
    case "h":
      return [`### ${b.text.en}`, ""]
    case "p":
      return [b.text.en, ""]
    case "list":
      return [...b.items.map((item) => `- ${item.en}`), ""]
    case "cmd":
    case "out":
      return ["```", ...b.lines, "```", ""]
    case "attest":
      return [`${ATTEST_NOTE.en} ${ATTEST_LINK.en}: ${GH_CLI_URL}`, ""]
    case "help":
      return [`Open an issue on GitHub (${ISSUES_URL}) with the output of zoyya doctor, or write to ${CONTACT_EMAIL}.`, ""]
  }
}

export function llmsFullTxt(): string {
  const guides = GUIDES.flatMap((g) => [`## Guide: ${g.title.en}`, "", g.description.en, "", ...g.blocks.flatMap(block)])
  const commands = REF.commands.flatMap((c) => [
    `### ${c.path}`,
    "",
    `${c.soon ? "Coming soon. " : ""}${c.short.en}.`,
    "",
    "```",
    c.usage,
    "```",
    "",
    ...c.flags.map(flagLine),
    ...(c.flags.length ? [""] : []),
    ...(c.examples.length ? ["Examples:", "", "```", ...c.examples, "```", ""] : []),
    TIER[c.tier].en,
    ...(c.admin ? [ADMIN_NOTE.en] : []),
    ...c.confirm.map((x) => `${APPROVAL[x.tier]?.en} ${x.when.en}.`),
    ...(c.errors.length ? [`Error codes: ${c.errors.join(", ")}.`] : []),
    "",
  ])
  const exits = REF.exits.map((e) => `- ${e.code}: ${e.meaning.en}`)
  const errors = REF.errors.map((e) => `- ${e.code} (exit ${e.exit}): ${ERROR_HELP[e.code].en.means} ${ERROR_HELP[e.code].en.fix}`)
  return [
    llmsTxt(),
    ...guides,
    `## Commands (${REF.release})`,
    "",
    ...commands,
    "## Global flags",
    "",
    "Every command also takes these flags.",
    "",
    ...REF.globalFlags.map(flagLine),
    "",
    "## The JSON envelope",
    "",
    `Every command prints this envelope with -o json. Contract version ${REF.contract}.`,
    "",
    ...REF.envelope.map((e) => `- \`${e.key}\`: ${e.meaning.en}`),
    "",
    "## Exit codes",
    "",
    ...exits,
    "",
    "## Error codes",
    "",
    ...errors,
    "",
  ].join("\n")
}
