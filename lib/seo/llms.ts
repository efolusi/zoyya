import { EFOLUSI_URL, ISSUES_URL, LICENSE_URL, RELEASE_URL, REPO_URL, SECURITY_URL } from "../addresses"
import { CLI_HOLDER, LEGAL_ENTITY } from "../legal"
import { PAGE_META } from "../site/meta"
import { PAGES, pathOf, type Lang } from "../site/i18n"
import { PRODUCTION_HOST } from "./hosts"
import { OPERATING_SYSTEMS, SOFTWARE_VERSION } from "./json-ld"

/**
 * /llms.txt (llmstxt.org): what zoyya is, its facts and its pages, for an agent that reads the site. Built
 * from the titles and descriptions the pages carry and the release the site describes, so it cannot drift
 * from them (test/llms.test.ts).
 */
export function llmsTxt(): string {
  const origin = `https://${PRODUCTION_HOST}`
  const pages = (lang: Lang) =>
    PAGES.map((page) => `- [${PAGE_META[page][lang].title}](${origin}${pathOf(lang, page)}): ${PAGE_META[page][lang].description}`)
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
  ].join("\n")
}
