import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import CATALOGUE from "../lib/docs/catalogue.json"
import { CommandPage, CommandsIndexPage, ErrorsPage, GuidePage } from "../components/site/docs/pages"
import { DOC_PAGES, type DocPage } from "../lib/docs/site"
import { LANGS, type Lang } from "../lib/site/i18n"
import { decode, SITE } from "./site"

/**
 * Every example the site shows (a command block, a code span, the rule file on the home page) against the
 * contract of the command line for a program: rule create, rule edit and import take a program by its full
 * path, or kernel, or *. A bare name such as curl is refused, and a rule made with one matches nothing, so an
 * example with one would fail for a reader who copies it.
 */

function render(lang: Lang, page: DocPage): string {
  if (page.kind === "command") return renderToStaticMarkup(createElement(CommandPage, { lang, slug: page.slug }))
  if (page.kind === "guide") return renderToStaticMarkup(createElement(GuidePage, { lang, slug: page.slug }))
  if (page.kind === "errors") return renderToStaticMarkup(createElement(ErrorsPage, { lang }))
  return renderToStaticMarkup(createElement(CommandsIndexPage, { lang }))
}

const PAGES = [
  ...SITE.map((p) => ({ path: p.path, html: p.html })),
  ...LANGS.flatMap((lang) => DOC_PAGES.map((page) => ({ path: `${lang} ${page.kind} ${"slug" in page ? page.slug : ""}`, html: render(lang, page) }))),
]

/** The text inside every <pre> and <code> of a page, tags dropped. */
function examplesOf(html: string): string[] {
  return [...html.matchAll(/<(pre|code)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => decode(m[2].replace(/<[^>]+>/g, "")))
}

/** The program values an example gives: `--program X`, `--via X`, `--program=X`, and `program = "X"` in a rule file. */
export function programsIn(text: string): string[] {
  const flags = [...text.matchAll(/--(?:program|via)[ =](?!or\b)("[^"]*"|'[^']*'|\S+)/g)].map((m) => m[1].replace(/^["']|["']$/g, ""))
  const keys = [...text.matchAll(/^\s*(?:program|via)\s*=\s*"([^"]*)"/gm)].map((m) => m[1])
  return [...flags, ...keys]
}

/** The command line's rule for a program value: a full path that does not end in a slash, kernel, or *. */
export const isProgram = (v: string) => v === "kernel" || v === "*" || (v.startsWith("/") && !v.endsWith("/"))

describe("examples and the program contract", () => {
  it("is the contract the catalogue states for --program and --via", () => {
    const create = CATALOGUE.data.commands.find((c) => c.path === "zoyya rule create")!
    for (const name of ["program", "via"]) {
      const usage = create.flags.find((f) => f.name === name)?.usage ?? ""
      expect(usage, name).toMatch(/full path/)
      expect(usage, name).toMatch(/kernel/)
    }
  })

  it("refuses a bare name and takes a full path", () => {
    expect(programsIn("zoyya rule create --program Spotify --action deny").every(isProgram)).toBe(false)
    expect(programsIn('program = "curl"').every(isProgram)).toBe(false)
    expect(programsIn("zoyya rule create --program /usr/bin/curl --via kernel").every(isProgram)).toBe(true)
  })

  it("gives every program in every example by its full path", () => {
    let seen = 0
    for (const page of PAGES) {
      for (const example of examplesOf(page.html)) {
        for (const v of programsIn(example)) {
          seen++
          expect(isProgram(v), `${page.path}: ${v} in ${example.slice(0, 120)}`).toBe(true)
        }
      }
    }
    expect(seen).toBeGreaterThan(5)
  })
})
