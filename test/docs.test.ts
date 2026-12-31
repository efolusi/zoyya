import { readFileSync } from "node:fs"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { FORMAT_TEXT, generate, serialise } from "../tools/docs-gen.mjs"
import CATALOGUE from "../lib/docs/catalogue.json"
import WORDS from "../lib/docs/words.id.json"
import { CommandPage, CommandsIndexPage, ErrorsPage, GuidePage } from "../components/site/docs/pages"
import { filterItems } from "../components/site/docs/search"
import { GH_CLI_URL, RELEASE_TAG } from "../lib/addresses"
import { linesOf } from "../lib/install"
import { CLI } from "../lib/cli/table"
import { ERROR_HELP } from "../lib/docs/errors"
import { GUIDES } from "../lib/docs/guides"
import { CLI_HOLDER, LEGAL_ENTITY } from "../lib/legal"
import { COMMAND_PAGES, DOC_PAGES, DOC_PATHS, GUIDE_PAGES, REF, docPath, restOf, type DocPage } from "../lib/docs/site"
import { docPageJsonLd, pageJsonLd } from "../lib/seo/json-ld"
import { llmsTxt } from "../lib/seo/llms"
import { LANGS, type Lang } from "../lib/site/i18n"
import { PAGE_META } from "../lib/site/meta"
import { attrs, decode, elementsWith, SITE, textOf } from "./site"

/**
 * The pages below /docs against the catalogue of the command line (lib/docs/catalogue.json, the output of
 * `zoyya schema -o json` at the release the site offers). The reference the pages read must be exactly what
 * tools/docs-gen.mjs makes from the catalogue now, so a catalogue that moves without the pages fails here.
 */

const DASH = /[\u2013\u2014]/
const wordsCopy = () => ({ ...(WORDS as Record<string, string>) })

function render(lang: Lang, page: DocPage): string {
  if (page.kind === "command") return renderToStaticMarkup(createElement(CommandPage, { lang, slug: page.slug }))
  if (page.kind === "guide") return renderToStaticMarkup(createElement(GuidePage, { lang, slug: page.slug }))
  if (page.kind === "errors") return renderToStaticMarkup(createElement(ErrorsPage, { lang }))
  return renderToStaticMarkup(createElement(CommandsIndexPage, { lang }))
}
const ALL = LANGS.flatMap((lang) => DOC_PAGES.map((page) => ({ lang, page, path: docPath(lang, restOf(page)), html: render(lang, page) })))

describe("the reference and the catalogue", () => {
  it("is exactly what tools/docs-gen.mjs makes from the committed catalogue", () => {
    expect(readFileSync("lib/docs/reference.json", "utf8")).toBe(serialise(generate(CATALOGUE, WORDS)))
  })

  it("is the catalogue of the release the site offers", () => {
    expect(`v${CATALOGUE.meta.version}`).toBe(RELEASE_TAG)
    expect(REF.release).toBe(RELEASE_TAG)
  })

  it("has a page for every command the catalogue can run, and no other", () => {
    const runnable = CATALOGUE.data.commands.filter((c) => c.runnable).map((c) => c.path)
    expect(COMMAND_PAGES.map((p) => p.title.en.replace(/ command$/, ""))).toEqual(runnable)
    expect(new Set(COMMAND_PAGES.map((p) => p.slug)).size).toBe(runnable.length)
  })

  it("marks Coming soon exactly the commands of a later release than the one offered", () => {
    const later = CATALOGUE.data.commands.filter((c) => c.release.localeCompare(RELEASE_TAG, undefined, { numeric: true }) > 0).map((c) => c.path)
    expect(REF.commands.filter((c) => c.soon).map((c) => c.path)).toEqual(later)
    expect(later).toContain("zoyya run")
  })

  it("stops on an English text with no Indonesian words, and on words the catalogue no longer has", () => {
    const missing = wordsCopy()
    delete missing["Change one setting"]
    expect(() => generate(CATALOGUE, missing)).toThrow(/no Indonesian text for:\nChange one setting/)
    expect(() => generate(CATALOGUE, { ...wordsCopy(), "an old text": "teks lama" })).toThrow(/no longer has:\nan old text/)
  })

  it("stops on a dash, and on a catalogue that is not a schema answer", () => {
    const words = wordsCopy()
    words["Change one setting"] = "Mengubah \u2014 satu pengaturan"
    expect(() => generate(CATALOGUE, words)).toThrow(/dash/)
    expect(() => generate({ ...CATALOGUE, ok: false }, WORDS)).toThrow(/not the answer/)
  })

  it("explains every error code of the catalogue, in both languages, and no other", () => {
    expect(Object.keys(ERROR_HELP).sort()).toEqual(CATALOGUE.data.error_codes.map((e) => e.code).sort())
    for (const [code, help] of Object.entries(ERROR_HELP))
      for (const lang of LANGS) {
        expect(help[lang].means, code).toMatch(/\.$/)
        expect(help[lang].fix, code).toMatch(/\.$/)
        expect(`${help[lang].means} ${help[lang].fix}`, code).not.toMatch(DASH)
      }
  })
})

describe("the guides", () => {
  const commandOf = (line: string) => {
    const words = line.replace(/^sudo\s+/, "").split(/\s+/)
    if (words[0] !== "zoyya" && words[0] !== "./zoyya") return undefined
    for (let n = words.length; n > 1; n--) {
      const c = REF.commands.find((x) => x.path === ["zoyya", ...words.slice(1, n)].join(" "))
      if (c) return { c, words }
    }
    throw new Error(`no command of the catalogue in: ${line}`)
  }

  it("name only built commands of the catalogue, with flags those commands take", () => {
    const global = REF.globalFlags.flatMap((f) => [`--${f.name}`, ...(f.shorthand ? [`-${f.shorthand}`] : [])])
    let seen = 0
    for (const guide of GUIDES)
      for (const block of guide.blocks) {
        if (block.kind !== "cmd") continue
        for (const line of block.lines.flatMap((l) => l.split(" && "))) {
          const found = commandOf(line.trim())
          if (!found) continue
          seen++
          expect(found.c.soon, line).toBe(false)
          const flags = [...global, ...found.c.flags.map((f) => `--${f.name}`)]
          for (const word of found.words.filter((w) => w.startsWith("-"))) expect(flags, line).toContain(word.split("=")[0])
        }
      }
    expect(seen).toBeGreaterThan(15)
  })

  it("say every step in both languages, with no dash", () => {
    for (const guide of GUIDES) {
      for (const lang of LANGS) {
        expect(guide.title[lang]).toBeTruthy()
        expect(guide.description[lang].length, `${guide.slug} ${lang}`).toBeGreaterThanOrEqual(110)
        expect(guide.description[lang].length, `${guide.slug} ${lang}`).toBeLessThanOrEqual(160)
      }
      for (const block of guide.blocks) {
        const texts = block.kind === "h" || block.kind === "p" ? [block.text] : block.kind === "list" ? block.items : []
        for (const text of texts) {
          expect(text.en, guide.slug).toBeTruthy()
          expect(text.id, guide.slug).toBeTruthy()
          expect(text.id, guide.slug).not.toBe(text.en)
          expect(`${text.en} ${text.id}`).not.toMatch(DASH)
        }
      }
    }
  })
})

describe("the output and the way out in the guides", () => {
  const outs = GUIDES.flatMap((g) => g.blocks).filter((b): b is Extract<typeof b, { kind: "out" }> => b.kind === "out")

  it("quote output only from the README, a test or the code of the command line that prints it", () => {
    expect(outs.length).toBeGreaterThan(1)
    for (const block of outs) {
      expect(block.source).toMatch(/^(README\.md|internal\/cli\/[a-z_]+\.go)$/)
      for (const fill of block.fills ?? []) {
        expect(fill.source).toMatch(/^internal\/[a-z_/]+\.go$/)
        expect(block.lines.some((line) => line.includes(fill.text)), fill.text).toBe(true)
      }
    }
  })

  it("show what success looks like after the install, zoyya status and zoyya doctor", () => {
    // the first-use guide, in its order: the install, zoyya status, zoyya doctor, each with what it prints
    const first = GUIDES.find((g) => g.slug === "first-use")!.blocks
    const texts = first.map((b) => (b.kind === "out" ? `out:${b.lines.join("\n")}` : b.kind === "cmd" ? `cmd:${b.lines.join("\n")}` : ""))
    const at = (pattern: RegExp) => texts.findIndex((text) => pattern.test(text))
    const order = [
      at(/^cmd:[\s\S]*sudo zoyya service install$/),
      at(/^out:zoyyad is installed from the package, enabled at boot and running/),
      at(/^cmd:zoyya status$/),
      at(/^out:service  running/),
      at(/^cmd:zoyya doctor$/),
      at(/^out:[\s\S]*check\(s\) failed\.$/),
      at(/^out:Nothing that was checked is wrong\.$/),
    ]
    expect(order.every((n) => n >= 0), String(order)).toBe(true)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
  })

  // CI checks sgnd/zoyya out at the pinned commit (ZOYYA_CLI_DIR); there every quoted line is held to the file it names.
  it.skipIf(!process.env.ZOYYA_CLI_DIR)("quote output word for word from the file named, at the pinned commit", () => {
    const read = (path: string) => readFileSync(`${process.env.ZOYYA_CLI_DIR}/${path}`, "utf8")
    for (const block of outs) {
      const source = read(block.source)
      // A value the program fills in at run time is held to the file that holds it; every other piece is in the
      // source. A row of a list holds a local time the test fills in at run time.
      const fills = ["2026-12-01 09:00:00", ...(block.fills ?? []).map((fill) => fill.text)]
      for (const fill of block.fills ?? []) expect(read(fill.source), fill.text).toContain(`"${fill.text}"`)
      for (const line of block.lines) {
        const pieces = fills.reduce((parts, fill) => parts.flatMap((part) => part.split(fill)), [line])
        for (const piece of pieces) expect(source, line).toContain(piece.trimEnd())
      }
    }
  })

  it("give the whole way out of a closed network, as the README of the release says", () => {
    for (const slug of ["rules-and-modes", "troubleshooting"]) {
      const lines = GUIDES.find((g) => g.slug === slug)!.blocks.flatMap((b) => (b.kind === "cmd" ? b.lines : []))
      for (const line of ["sudo systemctl disable --now zoyyad", "sudo rm -r /sys/fs/bpf/zoyya", "sudo nft delete table inet zoyya"]) expect(lines, slug).toContain(line)
    }
  })
})

describe("the docs pages", () => {
  it.each(ALL.filter((p) => p.page.kind !== "commands").map((p) => [p.path, p] as const))("%s names no release number in its text (only Available or Coming soon)", (_path, { html }) => {
    expect(textOf(html.replace(/<pre[\s\S]*?<\/pre>/g, ""))).not.toMatch(/\bv\d+\.\d+\.\d+\b/)
  })

  it("are the same pages in both languages, each once", () => {
    expect(new Set(DOC_PATHS).size).toBe(DOC_PATHS.length)
    expect(DOC_PATHS).toHaveLength(2 * (GUIDES.length + COMMAND_PAGES.length + 2))
    for (const path of DOC_PATHS.filter((p) => p.startsWith("/en/"))) expect(DOC_PATHS).toContain(`/id${path.slice(3)}`)
    for (const path of DOC_PATHS) expect(path).toMatch(/^\/(en|id)\/docs\//)
  })

  it.each(ALL.map((p) => [p.path, p] as const))("%s has one h1, unique ids, no dash, and a copy button for each code block", (_path, { html }) => {
    expect(html.match(/<h1\b/g)).toHaveLength(1)
    const ids = attrs(html, "id")
    expect(new Set(ids).size, ids.join(" ")).toBe(ids.length)
    expect(textOf(html)).not.toMatch(DASH)
    // Every code window copies a block that is on the page.
    for (const win of elementsWith(html, "data-ui")) {
      const target = /<code id="([^"]+)"/.exec(win.inner)?.[1]
      if (!target) continue
      expect(win.inner).toMatch(/class="[^"]*copy/)
    }
  })

  it.each(ALL.filter((p) => p.page.kind === "command").map((p) => [p.path, p] as const))("%s shows its usage, every flag, its errors and its state", (_path, { lang, page, html }) => {
    const c = REF.commands.find((x) => x.slug === page.slug)!
    const text = decode(html)
    expect(text).toContain(c.usage)
    for (const f of c.flags) expect(text).toContain(`--${f.name}`)
    for (const code of c.errors) expect(html).toContain(`href="${docPath(lang, `errors#${code}`)}"`)
    for (const example of c.examples) expect(text).toContain(example)
    expect(html.includes('data-soon=""')).toBe(c.soon || REF.commands.some((o) => o.group === c.group && o.slug !== c.slug && o.soon))
    expect(text).toContain(c.soon ? (lang === "en" ? "Coming soon" : "Segera hadir") : lang === "en" ? "Available" : "Tersedia")
  })

  it("links each error code of the index by an anchor the command pages use", () => {
    for (const lang of LANGS) {
      const html = ALL.find((p) => p.lang === lang && p.page.kind === "errors")!.html
      for (const e of REF.errors) expect(html).toContain(`id="${e.code}"`)
    }
  })

  it("link only to pages that exist", () => {
    const known = new Set([...DOC_PATHS, "/en", "/id", "/en/docs", "/id/docs", "/en/pricing", "/id/pricing", "/en/compare", "/id/compare", "/en/security", "/id/security", "/en/download", "/id/download"])
    for (const { path, html } of ALL)
      for (const href of attrs(html, "href").filter((h) => h.startsWith("/") && !/\.[a-z]+$/.test(h.split("#")[0].split("?")[0]))) {
        const [address, hash] = href.split("#")
        const route = address
        expect(known.has(route), `${path} links to ${href}`).toBe(true)
        if (hash && DOC_PATHS.includes(route)) {
          const target = ALL.find((p) => p.path === route)!.html
          expect(target, `${path} links to ${href}`).toContain(`id="${hash}"`)
        }
      }
  })

  it("name the language switch for the same page in the other language", () => {
    const en = ALL.find((p) => p.path === "/en/docs/commands/rule-create")!
    expect(en.html).toContain('href="/id/docs/commands/rule-create" hrefLang="id"')
    const id = ALL.find((p) => p.path === "/id/docs/commands/rule-create")!
    expect(id.html).toContain('href="/en/docs/commands/rule-create" hrefLang="en"')
  })
})

describe("what engines read", () => {
  it("names the holder in person as author, copyright holder and publisher of every docs page", () => {
    for (const lang of LANGS)
      for (const page of DOC_PAGES) {
        const graph = (docPageJsonLd(lang, page, "2026-12-26") as { "@graph": Record<string, unknown>[] })["@graph"]
        const article = graph.find((n) => n["@type"] === "TechArticle")!
        const person = graph.find((n) => n["@type"] === "Person")!
        expect(person.name).toBe(CLI_HOLDER)
        for (const key of ["author", "copyrightHolder", "publisher"]) expect(article[key]).toEqual({ "@id": person["@id"] })
        expect(article.url).toBe(`https://zoyya.efolusi.com${docPath(lang, restOf(page))}`)
        expect(article.dateModified).toBe("2026-12-26")
      }
  })

  it("never names the company as author, copyright holder or publisher on the docs home or any docs page", () => {
    const graphs = LANGS.flatMap((lang) => [pageJsonLd(lang, "docs", "2026-12-26"), ...DOC_PAGES.map((page) => docPageJsonLd(lang, page, "2026-12-26"))])
    for (const data of graphs) {
      const nodes = (data as { "@graph": Record<string, unknown>[] })["@graph"]
      const article = nodes.find((n) => n["@type"] === "TechArticle")!
      for (const key of ["author", "copyrightHolder", "publisher"]) {
        expect(article[key]).toEqual({ "@id": "https://efolusi.com/#holder" })
        expect(JSON.stringify(article[key])).not.toContain("#organization")
      }
      expect(nodes.find((n) => n["@type"] === "Person")?.name).toBe(CLI_HOLDER)
      expect(JSON.stringify(data)).not.toContain(LEGAL_ENTITY)
    }
  })

  it("leaves the date out when the build had no history", () => {
    const graph = (docPageJsonLd("en", GUIDE_PAGES[0], undefined) as { "@graph": Record<string, unknown>[] })["@graph"]
    expect(graph.find((n) => n["@type"] === "TechArticle")).not.toHaveProperty("dateModified")
  })

  it("lists every docs page in llms.txt, in both languages", () => {
    const text = llmsTxt()
    for (const path of DOC_PATHS) expect(text).toContain(`https://zoyya.efolusi.com${path}.md)`)
  })
})

describe("the search", () => {
  const items = [
    { title: "zoyya rule create command", description: "Create a rule", path: "/a", group: "Command" },
    { title: "Rules and the strict modes", description: "block-all rolls back", path: "/b", group: "Guide" },
    { title: "Zoyya error codes", description: "NEEDS_PERSON and the rest", path: "/c", group: "Reference" },
  ]
  it("finds pages that hold every word, in any case, and nothing for an empty query", () => {
    expect(filterItems(items, "RULE create").map((i) => i.path)).toEqual(["/a"])
    expect(filterItems(items, "rule").map((i) => i.path)).toEqual(["/a", "/b"])
    expect(filterItems(items, "needs_person").map((i) => i.path)).toEqual(["/c"])
    expect(filterItems(items, "   ")).toEqual([])
    expect(filterItems(items, "nothing-like-this")).toEqual([])
  })
  it("shows at most eight results", () => {
    const many = Array.from({ length: 20 }, (_, n) => ({ ...items[0], path: `/${n}` }))
    expect(filterItems(many, "rule")).toHaveLength(8)
  })
})

describe("the claims of the guides and the error help", () => {
  // As in test/pages.test.ts: a sentence that says protect, safe or block is held to what the command line does.
  // Each one below was read against the README of the release the site offers; a new one fails until it is read.
  const CLAIM = /\b(protect\w*|secur(e|es|ed|ity)|safe|safely|safety|guarantee\w*|prevent\w*|block\w*|shield\w*|defen[cs]e\w*|defend\w*|detect\w*|keeps? you|complete\w*|comprehensive|100%|bulletproof)\b/i
  const READ: string[] = [
     "Each step below downloads the file, checks it, installs it and starts the service. zoyyad is that service: it records and blocks connections.",
     "Start Zoyya, see which program talks to which host, block one program with a rule, and undo it. Each step has the one command to run.",
     "You see whether zoyyad runs, the mode, and the rules in force. A new install runs the mode silent-allow: it records every connection and blocks only what a rule denies.",
     "4. Block one program",
     "How a Zoyya rule allows or denies a program, what the four modes do, and how block-all rolls back after 60 seconds unless you confirm it.",
     "deny blocks it.",
     "silent-deny: it is blocked and logged. A rule that allows still lets it pass.",
     "block-all: everything is blocked, also what a rule allows. Only DNS and localhost pass.",
     "silent-deny and block-all are the strict modes. Change the mode:",
     "The 60 second rollback of block-all",
     "block-all can cut you off from the network. So it does not stay by itself. Turn it on:",
     "To leave block-all at once, set another mode. This works with the network cut:",
     "What to do when a Zoyya command fails: the check to run first, the common error codes, and the way out when a strict mode blocks the network.",
     "If a strict mode blocks what you need, set the default mode:",
     "The rule or profile is protected.",
     "The value is below a safe minimum.",
     "block-all was not confirmed in 60 seconds, so the mode before came back.",
     "Run the same command again within 60 seconds to keep block-all.",
    // Read against the sensor's code (internal/sensor/linux/nft_linux.go, bpf/sensor.c) at the release the site offers.
    "Zoyya judges only new connections that the computer starts. It does not touch connections that come in. So in every mode, block-all too, an open SSH session stays open and a new SSH login still reaches the computer.",
    "If you reach the computer only through such a tunnel or login step, a strict mode can lock you out. In silent-deny, allow it with a rule first. block-all lets no rule through, so keep a console at hand before you confirm it.",
  ]
  it("says them only in sentences read for it", () => {
    const texts: string[] = []
    for (const g of GUIDES) {
      texts.push(g.title.en, g.description.en)
      for (const b of g.blocks) texts.push(...(b.kind === "h" || b.kind === "p" ? [b.text.en] : b.kind === "list" ? b.items.map((i) => i.en) : []))
    }
    for (const help of Object.values(ERROR_HELP)) texts.push(help.en.means, help.en.fix)
    expect([...new Set(texts.filter((t) => CLAIM.test(t)))].filter((t) => !READ.includes(t))).toEqual([])
  })
})

describe("other firewall products are named on the compare page only", () => {
  const NAMES = /little ?snitch|littlesnitch|lulu|objective-see/i

  it("still finds the import --format flag in the catalogue, so its text is replaced", () => {
    const reference = readFileSync(new URL("../lib/docs/reference.json", import.meta.url), "utf8")
    expect(reference).toContain(FORMAT_TEXT)
  })

  it("names none of them in the text of any page but compare, its meta, the reference or the Indonesian words", () => {
    const hits: string[] = []
    for (const p of SITE) if (p.page !== "compare" && NAMES.test(p.html)) hits.push(p.path)
    for (const p of ALL) if (NAMES.test(p.html)) hits.push(p.path)
    for (const [page, meta] of Object.entries(PAGE_META)) if (page !== "compare" && NAMES.test(JSON.stringify(meta))) hits.push(`meta ${page}`)
    if (NAMES.test(readFileSync(new URL("../lib/docs/reference.json", import.meta.url), "utf8"))) hits.push("lib/docs/reference.json")
    if (NAMES.test(JSON.stringify(WORDS))) hits.push("lib/docs/words.id.json")
    expect(hits).toEqual([])
  })
})

describe("the first steps of a newcomer", () => {
  const html = (lang: Lang, slug: string) => ALL.find((p) => p.lang === lang && p.page.kind === "command" && p.page.slug === slug)!.html
  const flagRow = (page: string, name: string) => [...page.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)].map((m) => m[0]).find((row) => row.includes(`<code>--${name}</code>`)) ?? ""

  it.each(LANGS)("puts a command's mark in its heading, Coming soon or Available (%s)", (lang) => {
    for (const c of REF.commands) {
      const page = html(lang, c.slug)
      const heading = /<h1 class="docs-title">([\s\S]*?)<\/h1>/.exec(page)?.[1] ?? ""
      expect(heading, c.path).toContain(c.soon ? "badge-soon" : "badge-ready")
      expect(page.slice(page.indexOf("</h1>"), page.indexOf('id="usage"')), c.path).not.toContain("badge")
    }
  })

  it.each(LANGS)("marks the flags of rule create and rule edit that the release answers NOT_BUILT for, and no other (%s)", (lang) => {
    const soon = lang === "en" ? "Coming soon" : "Segera hadir"
    for (const slug of ["rule-create", "rule-edit"]) {
      const page = html(lang, slug)
      for (const name of ["profile", "group"]) expect(textOf(flagRow(page, name)).trim(), `${slug} --${name}`).toMatch(new RegExp(`${soon}$`))
      expect(textOf(flagRow(page, "direction")), slug).toContain(`incoming: ${soon}`)
      expect(textOf(flagRow(page, "expires")), slug).toContain(`quit, logout, restart: ${soon}`)
      for (const name of ["program", "host", "action", "port", "dry-run"]) expect(flagRow(page, name), `${slug} --${name}`).not.toContain("data-soon")
    }
    expect(textOf(flagRow(html(lang, "rule-create"), "connection")).trim()).toMatch(new RegExp(`${soon}$`))
  })

  it("shows no example that gives a flag the release does not build", () => {
    const create = REF.commands.find((c) => c.path === "zoyya rule create")!
    expect(create.examples.length).toBeGreaterThan(0)
    for (const example of create.examples) expect(example).not.toMatch(/--(connection|profile|group)\b/)
  })

  it("writes every example of a command that needs admin rights with sudo in front, as the page says", () => {
    let seen = 0
    for (const c of REF.commands) for (const example of c.examples) {
      seen++
      expect(example.startsWith("sudo "), example).toBe(c.admin)
    }
    expect(seen).toBeGreaterThan(20)
    expect(REF.commands.find((c) => c.path === "zoyya service install")!.examples).toContain("sudo zoyya service install")
  })

  it.each(LANGS)("says beside every install block that gh attestation verify needs the GitHub CLI and can be skipped (%s)", (lang) => {
    const note = lang === "en" ? "gh attestation verify needs the GitHub CLI (gh). Without it, skip that line" : "gh attestation verify butuh GitHub CLI (gh). Tanpa gh, lewati baris itu"
    const count = (text: string, part: string) => text.split(part).length - 1
    let blocks = 0
    // a page of the site: one note under each block; a guide: one note before its first block
    for (const { path, html } of SITE.filter((p) => p.lang === lang)) {
      const n = [...html.matchAll(/<pre\b(?:(?!<\/pre>)[\s\S])*?<\/pre>/g)].filter((m) => m[0].includes("gh attestation verify ")).length
      blocks += n
      expect(count(decode(html), note), path).toBe(n)
    }
    for (const { path, html } of ALL.filter((p) => p.lang === lang && p.page.kind === "guide")) {
      if (!/<pre\b(?:(?!<\/pre>)[\s\S])*?gh attestation verify /.test(html)) continue
      blocks++
      expect(decode(html), path).toContain(note)
    }
    expect(blocks).toBeGreaterThanOrEqual(5)
    // and where to get it: the link stands right after each note
    for (const { path, html } of [...SITE, ...ALL].filter((p) => p.lang === lang && decode(p.html).includes(note)))
      expect(attrs(html, "href").filter((href) => href === GH_CLI_URL), path).toHaveLength(count(decode(html), note))
  })

  it("gives the first-use guide the install lines of both processors, and a request that shows the rule at work", () => {
    const blocks = GUIDES.find((g) => g.slug === "first-use")!.blocks
    const commands = blocks.flatMap((b) => (b.kind === "cmd" ? [b.lines.join("\n")] : []))
    for (const arch of ["amd64", "arm64"] as const) expect(commands).toContain(linesOf("deb", arch).join("\n"))
    // The rule, the request it stops, the row of the log, the undo, and the request again: all of one host.
    const at = (text: string, from = 0) => commands.indexOf(text, from)
    const rule = at("sudo zoyya rule create --program /usr/bin/curl --host example.com --action deny")
    const request = "curl --max-time 5 https://example.com"
    const order = [rule, at(request), at("zoyya connection list --focus example.com"), at("sudo zoyya rule remove r-00000003"), at(request, at(request) + 1)]
    expect(rule).toBeGreaterThan(-1)
    expect([...order].sort((a, b) => a - b)).toEqual(order)
    expect(new Set(order).size).toBe(order.length)
  })

  it("links the README of the release the site describes, not of main", () => {
    for (const p of SITE.filter((q) => q.page === "docs")) expect(attrs(p.html, "href"), p.path).toContain(`https://github.com/sgnd/zoyya/blob/${RELEASE_TAG}/README.md`)
    for (const p of SITE) for (const href of attrs(p.html, "href")) expect(href, p.path).not.toMatch(/github\.com\/sgnd\/zoyya#/)
  })

  it.each(LANGS)("gives the place to ask on the troubleshooting guide as links: an issue and the contact address (%s)", (lang) => {
    const page = ALL.find((p) => p.lang === lang && p.page.kind === "guide" && p.page.slug === "troubleshooting")!.html
    const help = page.slice(page.indexOf('id="help"'))
    expect(attrs(help, "href").slice(0, 2)).toEqual(["https://github.com/sgnd/zoyya/issues", "mailto:hi@efolusi.com"])
  })
})

describe("a person's yes and the approval flags", () => {
  const index = (lang: Lang) => ALL.find((p) => p.lang === lang && p.page.kind === "commands")!.html
  const row = (html: string, name: string) => [...html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)].map((m) => textOf(m[0])).find((r) => r.includes(`--${name}`)) ?? ""

  it.each(LANGS)("says where --yes is listed that it opens no change for a person only: a password or a typed code does (%s)", (lang) => {
    const yes = row(index(lang), "yes")
    expect(yes).toContain(lang === "en" ? "does not open a change that is for a person only" : "tidak membuka perubahan yang hanya untuk manusia")
    expect(yes).toContain(lang === "en" ? "an admin's password or a typed code" : "kata sandi admin atau kode yang diketik")
    expect(row(index(lang), "allow-dangerous")).toContain(lang === "en" ? "does not open a change that is for a person only" : "tidak membuka perubahan yang hanya untuk manusia")
  })

  it.each(LANGS)("never tells a reader, who may be an agent, to add --yes on its own judgement (%s)", (lang) => {
    for (const [code, help] of Object.entries(ERROR_HELP)) {
      expect(help[lang].fix, code).not.toMatch(/if you mean it|jika Anda yakin/)
      if (!help[lang].fix.includes("--yes")) continue
      const [before] = help[lang].fix.split("--yes")
      expect(before, code).toContain(lang === "en" ? "a person's yes first" : "persetujuan manusia dulu")
    }
    for (const code of ["PROTECTED_TARGET", "CONFIRM_REQUIRED"]) expect(ERROR_HELP[code][lang].fix, code).toContain("--yes")
    for (const command of REF.commands.filter((c) => c.confirm.some((x) => x.flag === "--yes"))) {
      const text = textOf(ALL.find((p) => p.lang === lang && p.page.kind === "command" && p.page.slug === command.slug)!.html)
      expect(text, command.path).toContain(lang === "en" ? "Needs --yes, after a person's yes, when" : "Butuh --yes, setelah manusia setuju, saat")
    }
  })
})

describe("the newcomer walk of 2026-12-29, in the docs", () => {
  const guide = (slug: string) => GUIDES.find((g) => g.slug === slug)!
  const words = (slug: string, lang: Lang) =>
    guide(slug)
      .blocks.flatMap((b) => (b.kind === "h" || b.kind === "p" ? [b.text[lang]] : b.kind === "list" ? b.items.map((i) => i[lang]) : []))
      .join("\n")
  const page = (lang: Lang, slug: string) => ALL.find((p) => p.lang === lang && p.page.kind === "command" && p.page.slug === slug)!.html
  const row = (html: string, name: string) => [...html.matchAll(/<tr\b[^>]*>[\s\S]*?<\/tr>/g)].map((m) => m[0]).find((r) => r.includes(`<code>--${name}</code>`)) ?? ""
  const note = (html: string) => textOf(/<span class="flag-note">([\s\S]*?)<\/span>/.exec(html)?.[1] ?? "").trim()

  it.each(LANGS)("explains every action of a rule in the rules guide, each on its own line (%s)", (lang) => {
    // Seen: "hide and notify are the two other actions", explained on no page.
    const items = guide("rules-and-modes").blocks.flatMap((b) => (b.kind === "list" ? b.items.map((i) => i[lang]) : []))
    for (const action of CLI.ruleActions) expect(items.filter((i) => i.startsWith(`${action} `)), action).toHaveLength(1)
    for (const action of ["hide", "notify"]) expect(items.find((i) => i.startsWith(`${action} `)), action).toContain(lang === "en" ? "Coming soon" : "Segera hadir")
  })

  it.each(LANGS)("says where the password or the code comes from and where it is typed, where a guide first asks for it (%s)", (lang) => {
    // Seen: "Zoyya asks for your password or a code first." Where the code comes from was only hinted at.
    for (const slug of ["first-use", "rules-and-modes"]) {
      const text = words(slug, lang)
      expect(text, slug).toContain("polkit 125")
      expect(text, slug).toContain('"Type this code on this terminal and press Enter"')
      expect(text.indexOf("polkit 125"), slug).toBeGreaterThan(text.search(/password or a code|kata sandi atau kode/))
    }
  })

  it.each(LANGS)("names what the computer needs before the install, and how to check each (%s)", (lang) => {
    // Seen: the requirements only on /download; kernel BTF and cgroup v2 never explained; no check before the install.
    const blocks = guide("install").blocks
    const at = blocks.findIndex((b) => b.kind === "h" && b.id === "needs")
    const firstInstall = blocks.findIndex((b) => b.kind === "cmd" && b.lines.some((l) => l.includes("install")))
    expect(at).toBeGreaterThan(-1)
    expect(at).toBeLessThan(firstInstall)
    const text = words("install", lang)
    for (const part of ["Linux 5.9", "BTF", "/sys/kernel/btf/vmlinux", "cgroup v2", "/sys/fs/cgroup", "systemd", "polkit 125", "polkit 126", "/usr/local/share/polkit-1/actions"]) expect(text, part).toContain(part)
    const checks = blocks.slice(at, firstInstall).flatMap((b) => (b.kind === "cmd" ? b.lines : []))
    expect(checks).toEqual(["uname -r", "ls /sys/kernel/btf/vmlinux", "stat -fc %T /sys/fs/cgroup", "systemctl --version", "pkaction --version"])
  })

  it.each(LANGS)("lists the values of --group on connection list, with the one not built marked (%s)", (lang) => {
    // Seen: --group, "the grouping of a read, or the rule group of a rule": no list of values.
    const r = row(page(lang, "connection-list"), "group")
    for (const value of ["program", "domain", "server", "country"]) expect(note(r), value).toContain(value)
    expect(textOf(r)).toContain(`country: ${lang === "en" ? "Coming soon" : "Segera hadir"}`)
    expect(textOf(row(page(lang, "connection-list"), "denied")).trim()).toMatch(lang === "en" ? /Coming soon$/ : /Segera hadir$/)
  })

  it.each(LANGS)("says under --identity and --signed of rule create and rule edit what they do on Linux (%s)", (lang) => {
    for (const slug of ["rule-create", "rule-edit"]) {
      const identity = note(row(page(lang, slug), "identity"))
      expect(identity, slug).toContain("signer:")
      expect(identity, slug).toContain("sha256:")
      expect(identity, slug).toContain("zoyya rule check")
      expect(identity, slug).toContain("zoyya rule show")
      expect(identity, slug).toMatch(lang === "en" ? /On Linux a signer: identity matches no program/ : /Di Linux, identitas signer: tidak cocok dengan program apa pun/)
      expect(note(row(page(lang, slug), "signed")), slug).toMatch(lang === "en" ? /On Linux it reads no code signature/ : /Di Linux, Zoyya tidak membaca tanda tangan kode/)
    }
  })

  it.skipIf(!process.env.ZOYYA_CLI_DIR)("finds the prompt of the person check and the code's length in the command line, at the pinned commit", () => {
    const read = (path: string) => readFileSync(`${process.env.ZOYYA_CLI_DIR}/${path}`, "utf8")
    expect(read("cmd/zoyya/daemon.go")).toContain("Type this code on this terminal and press Enter: %s")
    expect(read("internal/presence/check.go")).toContain("var b [6]byte")
    expect(read("internal/presence/polkit.go")).toContain("const MinPolkit = 125")
    expect(read("README.md")).toContain("the archive install puts it in `/usr/local/share/polkit-1/actions`, which polkit reads from version 126")
    expect(read("internal/sensor/linux/probe.go")).toContain('"the kernel describes its types (/sys/kernel/btf/vmlinux)"')
    expect(read("internal/sensor/linux/sensor_linux.go")).toContain('const rootCgroup = "/sys/fs/cgroup"')
  })
})
