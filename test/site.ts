import { createElement, type ReactElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { SitePage } from "../components/site/chrome"
import { ComparePage } from "../components/site/pages/compare"
import { DocsPage } from "../components/site/pages/docs"
import { DownloadPage } from "../components/site/pages/download"
import { HomePage } from "../components/site/pages/home"
import { PricingPage } from "../components/site/pages/pricing"
import { SecurityPage } from "../components/site/pages/security"
import { LANGS, PAGES, pathOf, type Lang, type Page } from "../lib/site/i18n"

const BODY: Record<Page, (props: { lang: Lang }) => ReactElement> = {
  home: HomePage,
  pricing: PricingPage,
  compare: ComparePage,
  security: SecurityPage,
  docs: DocsPage,
  download: DownloadPage,
}

/** The markup of one page, as its route renders it (header, page, footer), without the root layout. */
export function markupOf(lang: Lang, page: Page): string {
  return renderToStaticMarkup(createElement(SitePage, { lang, page, moments: page === "home", children: createElement(BODY[page], { lang }) }))
}

/** Every page of the site: its language, its name, its path and its markup. */
export const SITE = LANGS.flatMap((lang) => PAGES.map((page) => ({ lang, page, path: pathOf(lang, page), html: markupOf(lang, page) })))

const ENTITIES: Record<string, string> = { "&amp;": "&", "&quot;": '"', "&#x27;": "'", "&lt;": "<", "&gt;": ">", "&#39;": "'" }
export const decode = (value: string) => value.replace(/&(amp|quot|#x27|lt|gt|#39);/g, (m) => ENTITIES[m])

/** The visible text of a piece of markup: tags dropped, blocks kept apart by a newline. */
export function textOf(html: string): string {
  return decode(
    html
      .replace(/<script[\s\S]*?<\/script>/g, "")
      .replace(/<svg[\s\S]*?<\/svg>/g, "")
      .replace(/<\/(p|li|div|h1|h2|h3|h4|summary|td|th|pre|span class="chip[^"]*"|section|header|footer|nav|a)>/g, "</$1>\n")
      .replace(/<br\s*\/?>/g, "\n")
      .replace(/<\/b></g, "</b>\n<")
      .replace(/<[^>]+>/g, ""),
  )
}

/** The markup without the blocks a Coming soon label covers (`data-soon-block`): what is left must be true today. */
export function withoutSoonBlocks(html: string): string {
  let out = html
  for (;;) {
    const block = elementsWith(out, "data-soon-block")[0]
    if (!block) return out
    const at = out.indexOf(block.open)
    out = out.slice(0, at) + out.slice(at + block.open.length + block.inner.length)
  }
}

/** The sentences of a text, cut after . ! or ? and at line ends. */
export function sentencesOf(text: string): string[] {
  return text
    .split(/\n|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
}

/** The values of one attribute in a piece of markup. */
export const attrs = (html: string, name: string) => [...html.matchAll(new RegExp(`\\s${name}="([^"]*)"`, "g"))].map((m) => decode(m[1]))

/** The inner markup of every element that carries an attribute (`data-output="…"`), keyed by its value. */
export function elementsWith(html: string, attr: string): { value: string; inner: string; tag: string; open: string }[] {
  const out: { value: string; inner: string; tag: string; open: string }[] = []
  for (const m of html.matchAll(new RegExp(`<([a-z]+)[^>]*\\s${attr}="([^"]*)"[^>]*>`, "g"))) {
    const tag = m[1]
    const start = (m.index ?? 0) + m[0].length
    // Find the closing tag of this element, counting nested elements of the same name.
    let depth = 1
    let at = start
    const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, "g")
    re.lastIndex = start
    let next: RegExpExecArray | null
    while (depth > 0 && (next = re.exec(html))) {
      depth += next[1] ? -1 : 1
      at = next.index
    }
    out.push({ value: decode(m[2]), inner: html.slice(start, at), tag, open: m[0] })
  }
  return out
}

/** A piece of markup without the elements that carry an attribute with this value (any value when none is given). */
function withoutElements(html: string, attr: string, value?: string): string {
  let out = html
  for (;;) {
    const found = elementsWith(out, attr).find((e) => value === undefined || e.value === value)
    if (!found) return out
    const at = out.indexOf(found.open)
    out = out.slice(0, at) + out.slice(at + found.open.length + found.inner.length)
  }
}

/**
 * The texts a reader sees in the main part of a page that its Markdown copy does not have, in the order of the page.
 * What the copy leaves out on purpose is named here, apart from tools/markdown.mjs, so a part that the tool starts to
 * drop is found: pictures with their labels, menus, buttons, the search, and the drawn number of a step.
 */
export function missingFromMarkdown(html: string, markdown: string): string[] {
  let main = (/<main\b[\s\S]*?<\/main>/.exec(html)?.[0] ?? "").replace(/<svg\b[\s\S]*?<\/svg>|<(nav|button|script)\b[\s\S]*?<\/\1>|<span class="n">\d+<\/span>/g, "")
  main = withoutElements(withoutElements(main, "data-art"), "role", "search")
  // Only letters and digits are compared: the signs of Markdown and the spaces between two parts are the tool's own.
  const bare = (text: string) => text.replace(/[^\p{L}\p{N}]+/gu, "")
  const copy = bare(markdown)
  const missing: string[] = []
  let at = 0
  for (const text of main.split(/<[^>]+>/).map(decode)) {
    const words = bare(text)
    if (!words) continue
    const found = copy.indexOf(words, at)
    if (found === -1) missing.push(text.trim())
    else at = found + words.length
  }
  return missing
}
