import { describe, expect, it } from "vitest"
import { pageMarkdown, pagesOf, toMarkdown } from "../tools/markdown.mjs"
import { ARCHES, KIND_NAME, KINDS, linesOf } from "../lib/install"
import { LANGS } from "../lib/site/i18n"
import { elementsWith, markupOf, missingFromMarkdown, SITE } from "./site"

// The Markdown copy of a page, made from its own markup (tools/markdown.mjs).
const BASE = "https://zoyya.efolusi.com/en/docs"
const md = (html: string) => toMarkdown(html, BASE)

describe("the Markdown of a piece of a page", () => {
  it("writes headings, paragraphs and links, each link with its full address", () => {
    expect(md('<h1 class="a">Get <code>zoyya</code></h1><p>Read <a href="/en/pricing">the prices</a>, or <a href="#first">start</a>.</p>')).toBe(
      "# Get `zoyya`\n\nRead [the prices](https://zoyya.efolusi.com/en/pricing), or [start](https://zoyya.efolusi.com/en/docs#first).",
    )
  })

  it("keeps a code block as it is, its spaces, signs and lines", () => {
    expect(md('<pre tabindex="0"><span class="p">$</span> a &quot;*&quot; \\\n    --b &lt;c&gt;\n</pre>')).toBe('```\n$ a "*" \\\n    --b <c>\n```')
  })

  it("writes lists, also with blocks in an item, and a definition list as paragraphs", () => {
    expect(md("<ul><li>one</li><li><div><b>Two</b><span>its line.</span></div><p>more</p></li></ul>")).toBe("- one\n- **Two** its line.\n\n  more")
    expect(md('<ol><li><span class="n">1</span><code>a</code></li><li>b</li></ol>')).toBe("1. `a`\n2. b")
    expect(md("<dl><div><dt><code>USAGE</code></dt><dd>A word is wrong.</dd></div></dl>")).toBe("`USAGE`\n\nA word is wrong.")
  })

  it("writes a table with its header row, and a bar in a cell as text", () => {
    expect(md("<table><thead><tr><th>Flag</th><th>Value</th></tr></thead><tbody><tr><th>--<!-- -->a</th><td><p>x|y</p><div>z</div></td></tr></tbody></table>")).toBe(
      "| Flag | Value |\n| --- | --- |\n| --a | x\\|y z |",
    )
  })

  it("keeps a badge in brackets, apart from the text it stands beside", () => {
    expect(md('<h2>zoyya run<!-- --> <span data-slot="badge">Coming soon</span></h2><p>a group<span class="flag-soon"><span data-slot="badge">Coming soon</span></span></p>')).toBe(
      "## zoyya run (Coming soon)\n\na group (Coming soon)",
    )
  })

  it("puts no space before a sign that follows a link, a code or a list of codes", () => {
    expect(md("<p>See <a href=\"/en\">home</a>: <span><code>a</code></span><span>, <code>b</code></span>.</p>")).toBe("See [home](https://zoyya.efolusi.com/en): `a`, `b`.")
  })

  it("leaves out what is not the text of the page: pictures, labels on them, icons, buttons, menus and the search", () => {
    const parts = '<svg role="img"><path d="M0 0"/></svg><div class="art"><span>npm</span></div><button>Copy</button><nav><a href="/en">Docs</a></nav><div role="search"><label>Find</label></div>'
    expect(md(`${parts}<p><span aria-hidden="true">x</span>text</p>`)).toBe("text")
  })

  it("writes a sign of Markdown in the text as text", () => {
    expect(md("<p>every allow-* &lt;b&gt; and `x`</p>")).toBe("every allow-\\* \\<b> and \\`x\\`")
  })

  it("stops on markup it cannot read, rather than write half a page", () => {
    expect(() => md("<p><b>a</p>")).toThrow("</p> closes <b>")
    expect(() => md("<div><p>a</p>")).toThrow("<div> is not closed")
  })
})

describe("the Markdown copy of a page", () => {
  const head = '<head><title>Prices &amp; plans</title><meta name="description" content="What it costs."/><link rel="canonical" href="https://zoyya.efolusi.com/en/pricing"/></head>'

  it("has the title and the description of the page above the text of its main part", () => {
    expect(pageMarkdown(`<html>${head}<body><header>Menu</header><main id="main"><h1>Pricing</h1></main><footer>Foot</footer></body></html>`)).toBe(
      '---\ntitle: "Prices & plans"\ndescription: "What it costs."\n---\n\n# Pricing\n',
    )
    expect(() => pageMarkdown("<html><main></main></html>")).toThrow(/^the page has no (canonical address|title)$/)
  })

  it("is made of every page of both languages, and of no 404", () => {
    const routes = Object.fromEntries(["/en", "/en/docs/guides/install", "/id", "/en/missing", "/id/missing", "/_not-found", "/llms.txt"].map((r) => [r, {}]))
    expect(pagesOf({ routes })).toEqual(["/en", "/en/docs/guides/install", "/id"])
  })

  it.each(SITE.map((p) => [p.path, p] as const))("of %s starts with its h1 and holds every heading, and no markup", (path, p) => {
    const main = /<main\b[\s\S]*<\/main>/.exec(p.html)![0]
    const text = toMarkdown(main, `https://zoyya.efolusi.com${path}`)
    const prose = text.replace(/```[\s\S]*?```/g, "")
    expect(text).toMatch(/^# \S/)
    // The install tabs stand in the copy with a heading and a block for each tab, where the page has the block of one.
    const tabs = elementsWith(main, "data-markdown").length
    const all = KINDS.length * ARCHES.length
    expect(prose.match(/^#{1,6} \S/gm)).toHaveLength(main.match(/<h[1-6]\b/g)!.length + tabs * all)
    expect(text.match(/^```$/gm) ?? []).toHaveLength(2 * ((main.match(/<pre\b/g) ?? []).length + tabs * (all - 1)))
    expect(prose).not.toMatch(/<\/?(a|b|code|div|img|li|p|span|svg|ul)\b/)
    expect(prose).not.toMatch(/\]\((?!https:\/\/|mailto:)/)
  })

  it.each(LANGS)("of the download page has every tab of the install block: its heading and its commands (%s)", (lang) => {
    // Seen: the copy had the amd64 deb commands alone, with no name.
    const text = toMarkdown(markupOf(lang, "download").match(/<main\b[\s\S]*<\/main>/)![0], `https://zoyya.efolusi.com/${lang}/download`)
    let at = text.indexOf("\n### Linux\n")
    expect(at).toBeGreaterThan(-1)
    for (const kind of KINDS)
      for (const arch of ARCHES) {
        const block = `\n#### ${KIND_NAME[kind][lang]}, ${arch}\n\n\`\`\`\n${linesOf(kind, arch).map((line) => `$ ${line}`).join("\n")}\n\`\`\`\n`
        const next = text.indexOf(block, at)
        expect(next, `${kind} ${arch}`).toBeGreaterThan(at)
        at = next
      }
  })

  it("takes every tab of a tab panel: each one on the site names them all in data-markdown", () => {
    // A panel shows one tab, so its own text is only a part. One without data-markdown would lose the rest unseen.
    const panels = SITE.flatMap((p) => elementsWith(p.html, "role").filter((e) => e.value === "tabpanel").map((e) => ({ path: p.path, ...e })))
    expect(panels.map((e) => e.path)).toEqual(LANGS.map((lang) => `/${lang}/download`))
    for (const e of panels) expect(e.open + e.inner, `${e.path}: ${e.open}`).toMatch(/\sdata-markdown="[^"]+"/)
  })

  it.each(SITE.map((p) => [p.path, p] as const))("of %s has every text a reader sees on the page, in its order", (path, p) => {
    const main = /<main\b[\s\S]*<\/main>/.exec(p.html)![0]
    const text = toMarkdown(main, `https://zoyya.efolusi.com${path}`)
    expect(missingFromMarkdown(p.html, text)).toEqual([])
  })

  it("is found short when a part is dropped or moved, so the check above can fail", () => {
    const page = "<main><h1>One</h1><p>Two <b>words</b>.</p><table><tr><td>Three</td></tr></table><button>Copy</button></main>"
    expect(missingFromMarkdown(page, "# One\n\nTwo **words**.\n\n| Three |")).toEqual([])
    expect(missingFromMarkdown(page, "# One\n\n| Three |")).toEqual(["Two", "words"])
    expect(missingFromMarkdown(page, "| Three |\n\n# One\n\nTwo **words**.")).toEqual(["Three"])
  })
})
