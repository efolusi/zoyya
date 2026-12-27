import { ERROR_HELP } from "../docs/errors"
import { GUIDES, type Block } from "../docs/guides"
import { REF } from "../docs/site"
import { llmsTxt } from "./llms"

/**
 * /llms-full.txt: llms.txt followed by the whole docs in English, in one file, so an agent can read every
 * guide, command and error code without following a link. Built from the same data as the docs pages (the
 * guides, the catalogue of the release, the error help), so it cannot say what the pages do not
 * (test/llms.test.ts).
 */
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
    ...c.flags.map((f) => `- \`--${f.name}\`${f.shorthand ? ` (\`-${f.shorthand}\`)` : ""} (${f.type}): ${f.usage.en}`),
    ...(c.flags.length ? [""] : []),
    ...(c.examples.length ? ["Examples:", "", "```", ...c.examples, "```", ""] : []),
    `Tier: ${c.tier}. Since: ${c.release}.${c.errors.length ? ` Error codes: ${c.errors.join(", ")}.` : ""}`,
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
