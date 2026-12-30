import { describe, expect, it } from "vitest"
import { GET } from "../app/llms.txt/route"
import { RELEASE_TAG } from "../lib/addresses"
import { CLI_HOLDER } from "../lib/legal"
import { llmsTxt } from "../lib/seo/llms"
import { llmsFullTxt } from "../lib/seo/llms-full"
import { GET as GET_FULL } from "../app/llms-full.txt/route"
import { ADMIN_NOTE, APPROVAL, DOC_PAGES, REF, TIER, docPath, restOf } from "../lib/docs/site"
import { GUIDES } from "../lib/docs/guides"
import { LANGS, PAGES, pathOf } from "../lib/site/i18n"
import { PAGE_META } from "../lib/site/meta"

describe("/llms.txt", () => {
  const text = llmsTxt()

  it("starts with the name and the one-line description of the home page", () => {
    expect(text.split("\n").slice(0, 3)).toEqual(["# Zoyya", "", `> ${PAGE_META.home.en.description}`])
  })

  it("names the version of the release the site describes, so it cannot drift from it", () => {
    expect(text).toContain(`- Version of the command line: ${RELEASE_TAG.slice(1)} (https://github.com/sgnd/zoyya/releases/tag/${RELEASE_TAG})`)
    expect(text).toContain("- Systems: Linux; macOS and Windows: Coming soon")
    expect(text).toContain("- Source: https://github.com/sgnd/zoyya")
    expect(text).toContain(`- The command line: Made and published by ${CLI_HOLDER}`)
    expect(text).toContain("- The site, the apps and Zoyya Cloud: by PT Efolusi Dunia Teknologi (https://efolusi.com)")
  })

  it("links the Markdown copy of every page in both languages, with its own title and description", () => {
    for (const lang of LANGS) {
      for (const page of PAGES) {
        const { title, description } = PAGE_META[page][lang]
        expect(text).toContain(`- [${title}](https://zoyya.efolusi.com${pathOf(lang, page)}.md): ${description}`)
      }
    }
  })

  it("answers as plain text, made once at build time", async () => {
    const response = GET()
    expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8")
    expect(await response.text()).toBe(text)
    expect((await import("../app/llms.txt/route")).dynamic).toBe("force-static")
  })
})

describe("/llms.txt and the docs", () => {
  it("links every docs page in both languages, as the sitemap does", () => {
    const text = llmsTxt()
    for (const lang of LANGS) {
      for (const page of DOC_PAGES) expect(text).toContain(`(https://zoyya.efolusi.com${docPath(lang, restOf(page))}.md)`)
    }
  })
})

describe("/llms-full.txt", () => {
  const full = llmsFullTxt()

  it("starts with llms.txt, so the facts and links are the same", () => {
    expect(full.startsWith(llmsTxt())).toBe(true)
  })

  it("holds every guide, every command of the release and every error code", () => {
    for (const guide of GUIDES) expect(full).toContain(`## Guide: ${guide.title.en}`)
    expect(full).toContain(`## Commands (${RELEASE_TAG})`)
    for (const command of REF.commands) {
      expect(full).toContain(`### ${command.path}\n`)
      expect(full).toContain(command.usage)
    }
    for (const error of REF.errors) expect(full).toContain(`- ${error.code} (exit ${error.exit}): `)
  })

  const section = (path: string) => full.split(`\n### ${path}\n`)[1].split(/\n##/)[0]

  it("says of each command who may run it, whether it needs sudo and when it needs a person's approval", () => {
    for (const command of REF.commands) {
      const text = section(command.path)
      expect(text).toContain(TIER[command.tier].en)
      expect(text.includes(ADMIN_NOTE.en)).toBe(Boolean(command.admin))
      for (const x of command.confirm) expect(text).toContain(`${APPROVAL[x.tier].en} ${x.when.en}.`)
    }
    expect(REF.commands.some((c) => c.admin)).toBe(true)
    expect(REF.commands.some((c) => c.confirm.length > 0)).toBe(true)
  })

  it("holds the global flags and the fields of the JSON envelope", () => {
    for (const flag of REF.globalFlags) expect(full).toMatch(new RegExp(`\n- \`--${flag.name}\`[^\n]*: ${flag.usage.en}(\n|\\. )`))
    // A line under a flag on its page is in the file too: an agent reads it here.
    const noted = [...REF.globalFlags, ...REF.commands.flatMap((c) => c.flags)].flatMap((f) => ("note" in f && f.note ? [f.note.en] : []))
    expect(noted.length).toBeGreaterThan(4)
    for (const note of noted) expect(full).toContain(note)
    expect(full).toContain(`Contract version ${REF.contract}.`)
    for (const field of REF.envelope) expect(full).toContain(`- \`${field.key}\`: ${field.meaning.en}\n`)
  })

  it("states no version a command arrived in, as the docs pages state none", () => {
    expect(full).not.toContain("Since: ")
  })

  it("answers as plain text, made once at build time", async () => {
    const response = GET_FULL()
    expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8")
    expect(await response.text()).toBe(full)
    expect((await import("../app/llms-full.txt/route")).dynamic).toBe("force-static")
  })
})
