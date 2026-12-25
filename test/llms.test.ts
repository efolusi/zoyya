import { describe, expect, it } from "vitest"
import { GET } from "../app/llms.txt/route"
import { RELEASE_TAG } from "../lib/addresses"
import { CLI_HOLDER } from "../lib/legal"
import { llmsTxt } from "../lib/seo/llms"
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

  it("links every page in both languages, with its own title and description", () => {
    for (const lang of LANGS) {
      for (const page of PAGES) {
        const { title, description } = PAGE_META[page][lang]
        expect(text).toContain(`- [${title}](https://zoyya.efolusi.com${pathOf(lang, page)}): ${description}`)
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
