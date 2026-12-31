#!/usr/bin/env node
// Writes the Markdown copy of every page, for AI agents: /en/pricing answers it to `Accept: text/markdown`
// (lib/agent-answer.ts), and /en/pricing.md is the same file. It runs after `next build` and before OpenNext
// copies public/ into the Worker's assets (buildCommand in open-next.config.ts), so nothing is converted while a
// page is asked for.
//
//   node tools/markdown.mjs            reads .next, writes public/en.md, public/en/..., public/id.md, public/id/...
//
// A copy is made from the page Next prerendered, so it cannot say what the page does not: its title and
// description as front matter, then the text of <main>. Left out are the header and the footer (outside <main>),
// the side list and the breadcrumb of the docs, buttons, the search, the pictures with their labels, and the drawn number
// of a step, which its list already counts. A badge such as Coming soon stays, in brackets. A link names the full address of its page.
// An element that shows one of several parts at a time (the install tabs) names all of them, as Markdown, in
// data-markdown; the copy takes that text in its place.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { pathToFileURL } from "node:url"
import { markdownPage, markdownPath } from "@efolusi/meridian/agent"

const VOID = new Set(["br", "hr", "img", "input", "link", "meta"])
const INLINE = new Set(["a", "b", "br", "code", "em", "i", "img", "label", "small", "span", "strong"])
const LEFT_OUT = new Set(["button", "input", "nav", "script", "style", "template"])
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }

export const decode = (text) =>
  text.replace(/&(?:#x([0-9a-f]+)|#(\d+)|([a-z]+));/gi, (whole, hex, dec, name) =>
    hex ? String.fromCodePoint(parseInt(hex, 16)) : dec ? String.fromCodePoint(Number(dec)) : (ENTITIES[name] ?? whole),
  )

/** The tree of a piece of the markup React writes: every element closed, every attribute in double quotes. */
function parse(html) {
  const root = { tag: "", attrs: {}, children: [] }
  const open = [root]
  for (const m of html.matchAll(/<!--[\s\S]*?-->|<(\/?)([a-z][a-z0-9-]*)((?:\s+[^\s=>/]+(?:="[^"]*")?)*)\s*\/?>|[^<]+/gi)) {
    const top = open.at(-1)
    if (m[0].startsWith("<!--")) continue
    if (m[2] === undefined) {
      top.children.push(decode(m[0]))
      continue
    }
    const tag = m[2].toLowerCase()
    if (m[1]) {
      if (top.tag !== tag) throw new Error(`</${tag}> closes <${top.tag}>`)
      open.pop()
      continue
    }
    const attrs = Object.fromEntries([...m[3].matchAll(/([^\s=]+)(?:="([^"]*)")?/g)].map((a) => [a[1].toLowerCase(), decode(a[2] ?? "")]))
    const node = { tag, attrs, children: [] }
    top.children.push(node)
    if (!VOID.has(tag)) open.push(node)
  }
  if (open.length !== 1) throw new Error(`<${open.at(-1).tag}> is not closed`)
  return root
}

const isText = (node) => typeof node === "string"
const classes = (node) => (node.attrs.class ?? "").split(/\s+/)
const leftOut = (node) =>
  LEFT_OUT.has(node.tag) || node.attrs["aria-hidden"] === "true" || node.attrs.role === "search" || "hidden" in node.attrs || classes(node).some((name) => name === "art" || name === "n")
const isInline = (node) => isText(node) || INLINE.has(node.tag)
const raw = (node) => (isText(node) ? node : node.children.map(raw).join(""))
const squeeze = (text) => text.replace(/\s+/g, " ").trim()

/**
 * The text of inline nodes. Two parts that the page keeps apart with a gap of its stylesheet (a name and the line
 * under it, a text and its badge) have no space between them in the markup, so one is put there; a word inside a
 * sentence and the sign after it stay together.
 */
function inline(nodes, base) {
  let out = ""
  let after = ""
  for (const node of nodes) {
    if (!isText(node) && leftOut(node)) continue
    const text = isText(node) ? node.replace(/\s+/g, " ").replace(/[\\*`]/g, "\\$&").replace(/</g, "\\<") : element(node, base)
    if (!text) continue
    const glued = out !== "" && !/\s$/.test(out) && !/^\s/.test(text)
    const apart = isText(node) ? after === "element" && /^[\p{L}\p{N}]/u.test(text) : (after === "element" || !/[([{"'/\-]$/.test(out)) && !/^[,.;:)!?]/.test(text)
    out += glued && apart ? ` ${text}` : text
    after = isText(node) ? "text" : "element"
  }
  return out
}

/** One inline element as Markdown. */
function element(node, base) {
  if (node.tag === "br") return " "
  if (node.tag === "img") return node.attrs.alt ?? ""
  if (node.tag === "code") return `\`${squeeze(raw(node))}\``
  const inner = node.children.some((child) => !isInline(child)) ? blocks(node.children, base).join(" ") : inline(node.children, base)
  const text = inner.trim()
  if (!text) return ""
  if (node.attrs["data-slot"] === "badge") return `(${text})`
  if (node.tag === "a" && node.attrs.href) return `[${text}](${new URL(node.attrs.href, base).href})`
  if (node.tag === "b" || node.tag === "strong") return `**${text}**`
  return inner
}

/** The lines of a block under the mark of a list item. */
const indented = (text, by) => text.replace(/\n(?=[^\n])/g, `\n${" ".repeat(by)}`)

function table(node, base) {
  const all = (n, tag) => (isText(n) ? [] : n.tag === tag ? [n] : n.children.flatMap((child) => all(child, tag)))
  const rows = all(node, "tr").map((row) =>
    row.children.filter((cell) => cell.tag === "th" || cell.tag === "td").map((cell) => blocks(cell.children, base).join(" ").replace(/\|/g, "\\|")),
  )
  if (!rows.length) return []
  const line = (cells) => `| ${cells.join(" | ")} |`
  return [[line(rows[0]), line(rows[0].map(() => "---")), ...rows.slice(1).map(line)].join("\n")]
}

/** The blocks of a list of nodes: paragraphs, headings, lists, tables and code, each a string. */
function blocks(nodes, base) {
  const out = []
  let run = []
  const flush = () => {
    const text = inline(run, base).trim()
    if (text) out.push(text)
    run = []
  }
  for (const node of nodes) {
    if (isInline(node)) {
      run.push(node)
      continue
    }
    if (leftOut(node)) continue
    flush()
    if (node.attrs["data-markdown"]) {
      out.push(node.attrs["data-markdown"])
      continue
    }
    const heading = /^h([1-6])$/.exec(node.tag)
    if (heading) {
      const text = inline(node.children, base).trim()
      if (text) out.push(`${"#".repeat(Number(heading[1]))} ${text}`)
    } else if (node.tag === "pre") out.push(`\`\`\`\n${raw(node).replace(/\s+$/, "")}\n\`\`\``)
    else if (node.tag === "summary") out.push(`**${inline(node.children, base).trim()}**`)
    else if (node.tag === "table") out.push(...table(node, base))
    else if (node.tag === "ul" || node.tag === "ol") {
      const items = node.children
        .filter((item) => !isText(item) && !leftOut(item))
        .map((item, n) => {
          const mark = node.tag === "ol" ? `${n + 1}. ` : "- "
          return mark + indented(blocks(item.children, base).join("\n\n"), mark.length)
        })
      if (items.length) out.push(items.join("\n"))
    } else out.push(...blocks(node.children, base))
  }
  flush()
  return out
}

/** The Markdown of a piece of markup. `base` is the address of its page, which its links are read against. */
export function toMarkdown(html, base) {
  return blocks(parse(html.replace(/<svg\b[\s\S]*?<\/svg>/g, "")).children, base).join("\n\n")
}

/** The Markdown copy of a whole prerendered page. */
export function pageMarkdown(html) {
  const one = (what, pattern) => {
    const found = pattern.exec(html)?.[1]
    if (!found) throw new Error(`the page has no ${what}`)
    return decode(found)
  }
  const start = html.indexOf("<main")
  const end = html.indexOf("</main>", start)
  if (start === -1 || end === -1) throw new Error("the page has no <main>")
  return markdownPage({
    title: one("title", /<title>([^<]*)<\/title>/),
    description: one("description", /<meta name="description" content="([^"]*)"/),
    body: toMarkdown(html.slice(start, end + "</main>".length), one("canonical address", /<link rel="canonical" href="([^"]*)"/)),
  })
}

/** The pages of a build that get a copy: every prerendered page of a language but its 404. */
export function pagesOf(manifest) {
  return Object.keys(manifest.routes).filter((route) => /^\/(?:en|id)(?:\/|$)/.test(route) && !/^\/(?:en|id)\/missing$/.test(route))
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pages = pagesOf(JSON.parse(readFileSync(".next/prerender-manifest.json", "utf8")))
  if (!pages.length) throw new Error("the build in .next has no page: run next build first")
  for (const old of ["en", "en.md", "id", "id.md"]) rmSync(join("public", old), { recursive: true, force: true })
  for (const page of pages) {
    const file = join("public", markdownPath(page))
    let text
    try {
      text = pageMarkdown(readFileSync(join(".next/server/app", `${page}.html`), "utf8"))
    } catch (error) {
      throw new Error(`${page}: ${error.message}`)
    }
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, text)
  }
  console.log(`wrote the Markdown copy of ${pages.length} pages to public/`)
}
