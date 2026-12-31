import { markdownPath } from "@efolusi/meridian/agent"
import { CONTACT_EMAIL, EFOLUSI_URL, ISSUES_URL, LICENSE_URL, RELEASE_URL, REPO_URL, SECURITY_URL } from "../addresses"
import { CLI_HOLDER, LEGAL_ENTITY } from "../legal"
import { PAGE_META } from "../site/meta"
import { PAGES, pathOf, type Lang } from "../site/i18n"
import { DOC_PAGES, docPath, restOf } from "../docs/site"
import { PRODUCTION_HOST } from "./hosts"
import { OPERATING_SYSTEMS, SOFTWARE_VERSION } from "./json-ld"

/**
 * /llms.txt (llmstxt.org): what zoyya is, its facts and its pages, for an agent that reads the site. Built
 * from the titles and descriptions the pages carry and the release the site describes, so it cannot drift
 * from them (test/llms.test.ts). Each link leads to the Markdown copy of its page (tools/markdown.mjs).
 */
export function llmsTxt(): string {
  const origin = `https://${PRODUCTION_HOST}`
  const pages = (lang: Lang) =>
    PAGES.map((page) => `- [${PAGE_META[page][lang].title}](${origin}${markdownPath(pathOf(lang, page))}): ${PAGE_META[page][lang].description}`)
  // A command is written in backticks, as code: its name is the lower-case command, not the product name.
  const code = (text: string) => text.replace(/\bzoyya(?: [a-z][a-z-]*)+/g, (command) => `\`${command}\``)
  const docs = (lang: Lang) => DOC_PAGES.map((page) => `- [${code(page.title[lang])}](${origin}${markdownPath(docPath(lang, restOf(page)))}): ${code(page.description[lang])}`)
  return [
    "# Zoyya",
    "",
    `> ${PAGE_META.home.en.description}`,
    "",
    `- Version of the command line: ${SOFTWARE_VERSION} (${RELEASE_URL})`,
    `- Systems: ${OPERATING_SYSTEMS}; macOS and Windows: Coming soon`,
    "- Price: the command line is free; the apps and Zoyya Cloud are the paid plan: Coming soon",
    `- Licence: ${LICENSE_URL}`,
    `- Source: ${REPO_URL}`,
    `- Security: ${SECURITY_URL}`,
    `- Issues: ${ISSUES_URL}`,
    `- Contact: ${CONTACT_EMAIL}`,
    `- The command line: Made and published by ${CLI_HOLDER}`,
    `- The site, the apps and Zoyya Cloud: by ${LEGAL_ENTITY} (${EFOLUSI_URL})`,
    "",
    "## Pages",
    "",
    ...pages("en"),
    "",
    "## Halaman (Bahasa Indonesia)",
    "",
    ...pages("id"),
    "",
    "## Docs",
    "",
    "Guides, a page per command of the command line, with its flags, output and error codes, and the error index. Made from the catalogue that `zoyya schema -o json` prints.",
    "",
    ...docs("en"),
    "",
    "## Dokumentasi (Bahasa Indonesia)",
    "",
    ...docs("id"),
    "",
  ].join("\n")
}
