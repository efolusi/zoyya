import { existsSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { ART } from "../components/site/art-data"
import { CHANGELOG_URL, RELEASE_TAG, RELEASES_URL, REPO_URL } from "../lib/addresses"
import { SOURCES } from "../components/site/pages/compare"
import { SOON } from "../components/site/parts"
import { CLI_HOLDER, LEGAL_ENTITY } from "../lib/legal"
import { ALL_PATHS, CARD, PAGE_META } from "../lib/site/meta"
import { CLI, commandOf } from "../lib/cli/table"
import { DOC_PATHS } from "../lib/docs/site"
import { LANGS, otherLang, PAGES, pathOf } from "../lib/site/i18n"
import { CLAIMS, NOT_CLAIMS } from "./claims"
import { attrs, elementsWith, SITE, sentencesOf, textOf, withoutSoonBlocks } from "./site"

const page = (lang: "en" | "id", name: string) => SITE.find((p) => p.lang === lang && p.page === name)!

describe("every page", () => {
  it.each(SITE.map((p) => [p.path, p] as const))("has one h1 and no skipped heading level (%s)", (_path, p) => {
    const levels = [...p.html.matchAll(/<h([1-6])\b/g)].map((m) => Number(m[1]))
    expect(levels.filter((l) => l === 1)).toHaveLength(1)
    expect(levels[0]).toBe(1)
    for (let i = 1; i < levels.length; i++) expect(levels[i] - levels[i - 1], `${p.path}: h${levels[i - 1]} then h${levels[i]}`).toBeLessThanOrEqual(1)
  })

  it.each(SITE.map((p) => [p.path, p] as const))("shows its h1 from the first frame, outside the entrance (%s)", (_path, p) => {
    // The h1 is the phone LCP element: faded in from opacity 0, it put LCP near 4 s. The lines below it keep the entrance.
    const h1 = /<h1\b[^>]*>/.exec(p.html)?.[0] ?? ""
    expect(h1, p.path).not.toMatch(/\bclass="[^"]*\benter(-art)?\b/)
    // "enter" as a class of its own: enter-art, the picture's entrance, is another one.
    const entering = elementsWith(p.html.replace(/<svg\b[\s\S]*?<\/svg>/g, ""), "class").filter((e) => e.value.split(" ").includes("enter"))
    expect(entering.length, p.path).toBeGreaterThan(0)
    for (const e of entering) expect(e.inner, `${p.path}: an h1 inside ${e.open}`).not.toMatch(/<h1\b/)
  })

  it.each(SITE.map((p) => [p.path, p] as const))("draws every icon it names: none is an empty frame (%s)", (_path, p) => {
    // Meridian draws a bare name only inside IconNames; components/site/icon.tsx imports each glyph instead.
    const icons = [...p.html.matchAll(/<span[^>]*data-slot="icon"[^>]*>([\s\S]*?)<\/span>/g)]
    expect(icons.length, p.path).toBeGreaterThan(0)
    for (const [whole, inner] of icons) expect(inner, `${p.path}: ${whole.slice(0, 120)}`).toMatch(/<(path|circle|rect|line|polyline|polygon|ellipse)\b/)
  })

  it.each(SITE.map((p) => [p.path, p] as const))("links only to pages and sections that exist (%s)", (_path, p) => {
    for (const href of attrs(p.html, "href")) {
      if (/^https?:\/\//.test(href)) continue
      // The contact address (lib/addresses.ts): test/addresses.test.ts holds it.
      if (href.startsWith("mailto:")) continue
      // A file of public/ (the logo files React preloads, the icons): it is served as it is.
      if (existsSync(`public${href.split("?")[0]}`) && href !== "/") continue
      const [address, hash] = href.split("#")
      const path = address
      // A page below /docs: test/docs.test.ts renders those and checks their links and anchors.
      if (DOC_PATHS.includes(path)) continue
      const target = path === "" ? p : SITE.find((q) => q.path === path)
      expect(target, `${p.path}: ${href}`).toBeDefined()
      if (hash && hash !== "main") expect(attrs(target!.html, "id"), `${p.path}: ${href}`).toContain(hash)
    }
  })

  it.each(SITE.map((p) => [p.path, p] as const))("writes no style attribute, no <style> and no inline handler (%s)", (_path, p) => {
    // The Content-Security-Policy refuses all three (next.config.ts).
    expect(p.html).not.toMatch(/<[a-z][^>]*\sstyle="/)
    expect(p.html).not.toMatch(/<style\b/)
    expect(p.html).not.toMatch(/<[a-z][^>]*\son[a-z]+="/)
  })

  it.each(SITE.map((p) => [p.path, p] as const))("names every picture by what it shows, and every image (%s)", (_path, p) => {
    // a logo whose name stands in text beside it has an empty alt (the agent tiles); every other image is named
    for (const m of p.html.matchAll(/<img\b[^>]*>/g)) expect(m[0], p.path).toMatch(/\salt="/)
    for (const m of p.html.matchAll(/<div class="agent-tile"><span class="logo-chip"><img [^>]*alt="([^"]*)"[^>]*><\/span><b>([^<]+)<\/b>/g)) expect(m[1], m[2]).toBe("")
    for (const m of p.html.matchAll(/<span class="logo-chip"><img [^>]*alt="([^"]*)"[^>]*><\/span>(?!<b>)/g)) expect(m[1].length, p.path).toBeGreaterThan(0)
    for (const m of p.html.matchAll(/<svg\b[^>]*role="img"[^>]*>/g)) {
      const label = /aria-label="([^"]+)"/.exec(m[0])?.[1] ?? ""
      expect(label.length, `${p.path}: ${label}`).toBeGreaterThan(60)
      expect(label, p.path).not.toMatch(/illustration|isometric drawing|ilustrasi/i)
    }
  })

  it.each(SITE.map((p) => [p.path, p] as const))("shows no control that starts or pauses motion (%s)", (_path, p) => {
    // Per the design system: no start or pause button on any page; the flow rests within 5 s instead (site-css.test.ts).
    expect(p.html).not.toMatch(/class="pause"|Pause motion|Jeda gerak/)
  })

  it("is the same page in both languages: the same elements in the same order", () => {
    const shape = (html: string) => [...html.matchAll(/<([a-z0-9]+)\b/g)].map((m) => m[1]).join(" ")
    for (const p of SITE.filter((q) => q.lang === "en")) expect(shape(page("id", p.page).html), p.page).toBe(shape(p.html))
  })

  it("names every control and landmark in the language of the page", () => {
    const SAME = new Set(["Menu", "zoyya --help", "Terminal", "GitHub"])
    for (const p of SITE.filter((q) => q.lang === "id")) {
      const en = new Set(attrs(page("en", p.page).html, "aria-label"))
      for (const label of attrs(p.html, "aria-label")) if (!SAME.has(label)) expect(en.has(label), `${p.path}: ${label}`).toBe(false)
    }
  })

  it("links each page to the same page in the other language, marked with that language", () => {
    for (const p of SITE) {
      const other = otherLang(p.lang)
      expect(p.html, p.path).toContain(`href="${pathOf(other, p.page)}" hrefLang="${other}" lang="${other}"`)
    }
    expect(SITE.map((p) => p.path).sort()).toEqual([...ALL_PATHS].sort())
  })

  it("names the holder of the site and of the command line in the footer, as the command line's README does", () => {
    // efolusi/zoyya#9: the company holds the site; the free command line is © Sugeng Agung Suganda.
    for (const p of SITE) {
      const footer = textOf(/<footer[\s\S]*<\/footer>/.exec(p.html)?.[0] ?? "")
      expect(footer, p.path).toContain(`© 2026 ${LEGAL_ENTITY}.`)
      expect(footer, p.path).toContain(`© ${CLI_HOLDER}.`)
    }
  })

  it("has Meridian's header: the skip link first, the theme button with both faces, the menu tied to its panel", () => {
    for (const p of SITE) {
      const skip = p.html.search(/<a href="#main" class="ef-skip[ "]/)
      expect(skip, p.path).toBeGreaterThan(-1)
      expect(skip, p.path).toBeLessThan(p.html.indexOf('data-slot="site-header"'))
      // both faces, so the first frame is right before hydration (Meridian's sheet shows one)
      expect(p.html, p.path).toMatch(/data-slot="theme-toggle"[\s\S]*?data-theme-for="light"[\s\S]*?data-theme-for="dark"/)
      const menu = /<button type="button" class="ef-site-header__menu" aria-expanded="false" aria-controls="([^"]+)" aria-label="([^"]+)"/.exec(p.html)
      expect(menu, p.path).not.toBeNull()
      expect(menu![2]).toBe(p.lang === "en" ? "Open menu" : "Buka menu")
      expect(p.html, p.path).toContain(`id="${menu![1]}" class="ef-site-header__panel"`)
    }
  })
})

describe("the copy", () => {
  const text = (lang: "en" | "id") => SITE.filter((p) => p.lang === lang).map((p) => textOf(p.html)).join("\n")

  it.each(LANGS)("has no em dash or en dash (%s)", (lang) => {
    expect(text(lang)).not.toMatch(/[\u2013\u2014]/)
  })

  it.each(LANGS)("labels what is not built in its own language only (%s)", (lang) => {
    // A <pre> holds the command line's own output, word for word and in English on both languages.
    const words = SITE.filter((p) => p.lang === lang).map((p) => textOf(p.html.replace(/<pre\b[\s\S]*?<\/pre>/g, ""))).join("\n")
    expect(words).toContain(SOON[lang])
    expect(words).not.toContain(SOON[otherLang(lang)])
  })

  it.each(LANGS)("uses no marketing buzzword and no word of an unfinished product (%s)", (lang) => {
    const BUZZ = /\b(seamless\w*|powerful|revolutionary|cutting[- ]edge|next[- ]generation|effortless\w*|supercharge\w*|ai[- ]powered|game[- ]changer|world[- ]class)\b|revolusioner|canggih|terdepan|inovatif/i
    // The product is shown as it will ship; a part not built yet carries "Coming soon".
    const UNFINISHED =
      /\b(early|skeleton|in development|design stage|planned|roadmap|meant to|being built|not built|no date|beta)\b|tahap awal|masih awal|kerangka|rencana|sedang dibangun|belum dibangun|belum berfungsi/i
    expect(text(lang)).not.toMatch(BUZZ)
    expect(text(lang)).not.toMatch(UNFINISHED)
  })

  it.each(LANGS)("calls nothing a sample or planned, on the pages and in their titles and descriptions (%s)", (lang) => {
    // A part not built yet says "Coming soon", nothing else. A price
    // that is not set is said so in words, never shown as a "sample" number.
    const meta = PAGES.map((page) => `${PAGE_META[page][lang].title}\n${PAGE_META[page][lang].description}`).join("\n")
    for (const words of [text(lang), meta]) {
      expect(words).not.toMatch(/\b(samples?|planned|plans? to|contoh|direncanakan)\b/i)
      // nor that a price waits for a launch: the Coming soon badge says it
      expect(words).not.toMatch(/\bset when\b|\bships\b|\bditetapkan saat\b|\bdirilis\b/i)
    }
    for (const p of SITE.filter((q) => q.lang === lang)) expect(p.html, p.path).not.toMatch(/\$[1-9]|Rp\s?[1-9]/) // the free plan's $0 is a fact
  })

  it.each(LANGS)("has no waitlist, no sign-up and no form (%s)", (lang) => {
    expect(text(lang)).not.toMatch(/wait ?list|daftar tunggu|sign[ -]?up|subscribe|newsletter|early access|akses awal|notify me|beritahu saya/i)
    // The one input is the search of the docs (components/site/docs/search.tsx): it filters links on the page and sends nothing.
    for (const p of SITE.filter((q) => q.lang === lang)) expect(p.html.replace(/<input\b[^>]*class="docs-search-input"[^>]*type="search"[^>]*\/>/g, "")).not.toMatch(/<form\b|<input\b/)
  })

  it("says protect, secure, safe or block only in sentences read for it", () => {
    // A firewall page that says "protects" or "blocks" before a line of it does is the worst thing it could
    // say. Each sentence below was read against the command line: it names a tier or a page of the CLI's
    // own words, says what zoyya does NOT protect against, or describes a part labelled Coming soon beside it.
    // A new sentence with one of these words fails until it is read and added here.
    const CLAIM = /\b(protect\w*|secur(e|es|ed|ity)|safe|safely|safety|guarantee\w*|prevent\w*|block\w*|shield\w*|defen[cs]e\w*|defend\w*|detect\w*|keeps? you|complete\w*|comprehensive|100%|bulletproof)\b/i
    const READ = [
      "Security", // the name of the page, in the menu and the footer
      "Zoyya security: an agent can help, never loosen", // the title of that page
      "The Zoyya safety tiers", // the CLI's own name for them
      "Every command carries a safety tier.", // internal/tier
      "Every safety tier, rules and the strict modes", // what the free plan holds
      "Blocking", // the row of the comparison; zoyya's cell names the CLI's silent-deny and rule decisions
      "protected", // the name of a tier, printed by the CLI
      "It changes a protected target.", // the CLI's tier sentence
      "It turns off a check of Zoyya. It needs a person's yes.", // ditto
      "safety", // the name of a tier
      "block-all", // the name of a mode, printed by the CLI
      "block it and log it", // the silent-deny mode, the CLI's own words
      "block everything but DNS and localhost; goes back to the mode before after 60 seconds unless you confirm", // block-all, CHANGELOG of the pinned release
      "Blocks what no rule allows.", // silent-deny, CHANGELOG of the pinned release
      "block-all blocks everything but DNS and localhost, and goes back to the mode before after 60 seconds unless the same command confirms it.", // ditto
      "The question at the moment of the connection, the map and the traffic chart on the Mac; blocklists on the phone.", // the apps, Coming soon
      "iPhone and iPad: blocklists on the device", // ditto
      "Blocklists and your own rules on the device; answer a question of your Mac.", // ditto
      "Rules, profiles and blocklists in the app", // a fact of another firewall, on the compare page
      "What Zoyya does not protect against, so you can plan around it.", // the limits
      "Report a flaw", // the link to SECURITY.md
      "The docs and the security page hold the long ones.", // the name of the page
      // the command line's own output, word for word (lib/cli/command-table.json)
      "hostlist     Lists of blocked or allowed hosts: add, list, update, remove",
      "silent-deny   block it and log it; while zoyyad is gone only DNS and localhost pass (allow-dns, allow-localhost)",
      "block-all     block everything but DNS and localhost (allow-dns, allow-localhost); goes back to the mode before after 60 seconds unless you set block-all again to confirm",
      // the descriptions of the guides on the docs home (lib/docs/guides.ts), each read against the README of the pinned release
      "Start Zoyya, see which program talks to which host, block one program with a rule, and undo it.", // rule create --action deny, then rule remove
      "How a Zoyya rule allows or denies a program, what the four modes do, and how block-all rolls back after 60 seconds unless you confirm it.", // README, Modes
      "What to do when a Zoyya command fails: the check to run first, the common error codes, and the way out when a strict mode blocks the network.", // README, the way out at the console
    ]
    const hits = SITE.filter((p) => p.lang === "en").flatMap((p) => sentencesOf(textOf(p.html)).filter((s) => CLAIM.test(s)).map((s) => `${p.path}: ${s}`))
    const unread = [...new Set(hits.map((h) => h.replace(/^[^:]+: /, "")))].filter((s) => !READ.includes(s))
    expect(unread).toEqual([])
  })
})

describe("the install blocks", () => {
  // A block that installs a package must check its sum and where it was built first, on every page.
  const blocks = SITE.flatMap((p) => [...p.html.matchAll(/<pre\b[\s\S]*?<\/pre>/g)].map((m) => [p.path, textOf(m[0])] as const))
  const installs = blocks.filter(([, text]) => /\b(apt|dnf) install\b|\bservice install\b/.test(text) && /\bcurl\b/.test(text))

  it("are found on home and download", () => {
    const paths = new Set(installs.map(([path]) => path))
    for (const lang of LANGS) {
      expect(paths, lang).toContain(pathOf(lang, "home"))
      expect(paths, lang).toContain(pathOf(lang, "download"))
    }
  })

  it.each(["sha256sum -c", "gh attestation verify", "--signer-workflow sgnd/zoyya/.github/workflows/release.yml"])(
    "run %s before they install",
    (step) => {
      for (const [path, text] of installs) {
        const at = text.search(/\b(apt|dnf) install\b|\btar -xzf\b/)
        expect(at, `${path}: ${text}`).toBeGreaterThan(-1)
        expect(text.slice(0, at), `${path}: ${text}`).toContain(step)
      }
    },
  )
})

describe("what the pages say zoyya does", () => {
  // The words of a claim. A sentence with one of them, outside a block labelled Coming soon, outside a code
  // block and outside a link, is a claim about the command line as it is: test/claims.ts lists each with the
  // words of the command line behind it (test/cli-source.test.ts finds those words at the pinned commit).
  const CLAIM = /\b(allow\w*|deny|denies|denied|ask(s|ed)?|block\w*|decid\w*|enforc\w*|knows|sees|seen|records?|logs?|logged|prove[ns]?|proven|checks|checked|reads|hash\w*|tighten\w*|loosen\w*|watch\w*|shows|writes|refuse[sd]?|applies)\b/i

  it("makes no claim that is not read against the command line", () => {
    const unread = new Set<string>()
    for (const p of SITE.filter((q) => q.lang === "en")) {
      const html = withoutSoonBlocks(p.html)
        .replace(/<(pre|code|a)\b[\s\S]*?<\/\1>/g, "")
        .replace(/<span class="n">\d+<\/span>/g, "")
        .replace(/<span class="chip/g, '\n<span class="chip')
      for (const s of sentencesOf(textOf(html))) {
        if (!CLAIM.test(s) || s.includes(SOON.en) || s in CLAIMS || s in NOT_CLAIMS) continue
        unread.add(`${p.path}: ${s}`)
      }
    }
    expect([...unread]).toEqual([])
  })

  it.each(SITE.map((p) => [p.path, p] as const))("labels every block it marks as not built yet (%s)", (_path, p) => {
    // A block marked data-soon-block is left out of the claims check, so its Coming soon label must be in it.
    for (const block of elementsWith(p.html, "data-soon-block")) expect(block.inner, `${p.path}: ${block.open}`).toContain("data-soon")
  })

  it("marks as not built the parts the command line has not built: zoyya run, the agents, the mode ask, the apps", () => {
    const home = page("en", "home").html
    const soon = (id: string) => (elementsWith(home, "id").find((e) => e.value === id)?.open ?? "").includes("data-soon-block")
    expect(soon("run")).toBe(true)
    expect(home).toMatch(/<div class="agents-copy" data-soon-block="">/)
    expect(elementsWith(home, "data-mode").filter((m) => m.open.includes("data-soon-block")).map((m) => m.value)).toEqual(["ask"])
  })

  it.each(LANGS)("puts the Coming soon mark of zoyya run and of the agents in the heading, not in a row below it (%s)", (lang) => {
    const home = page(lang, "home").html
    for (const id of ["run", "agents"]) {
      const section = elementsWith(home, "id").find((e) => e.value === id)?.inner ?? ""
      const heading = /<h2 class="t-h2">([\s\S]*?)<\/h2>/.exec(section)?.[1] ?? ""
      expect(heading, id).toContain("data-soon")
      expect(textOf(heading), id).toContain(SOON[lang])
      // the copy column holds one mark, the heading's (the picture keeps its own label)
      const copy = section.slice(0, section.indexOf('class="agent-panel"') >= 0 ? section.indexOf('class="agent-panel"') : section.indexOf('class="vis-col'))
      expect(copy.match(/data-soon=""/g)?.length, id).toBe(1)
    }
  })

  it.each(LANGS)("answers how Zoyya differs from what works today, with no Coming soon part (%s)", (lang) => {
    const faq = elementsWith(page(lang, "home").html, "id").find((e) => e.value === "faq")?.inner ?? ""
    const answer = [...faq.matchAll(/<details[\s\S]*?<\/details>/g)].map((m) => textOf(m[0])).find((t) => /firewall lain|other firewalls/.test(t)) ?? ""
    expect(answer).toMatch(lang === "en" ? /one file/ : /satu file/)
    expect(answer).not.toContain(SOON[lang])
    expect(answer).not.toContain("zoyya run")
  })

  it.each(LANGS)("leads the paid plans nowhere until there is something to open, and says prices come with the apps (%s)", (lang) => {
    const plans = elementsWith(page(lang, "pricing").html, "id").find((e) => e.value === "plans")?.inner ?? ""
    // each card runs from its opening to the next card, or to the note under the cards
    const cards = plans.split(/(?=<div class="card plan)/).slice(1).map((c) => c.split('<p class="note">')[0])
    const paid = cards.filter((c) => c.includes("data-soon-block"))
    expect(paid).toHaveLength(2)
    for (const card of paid) expect(attrs(card, "href")).toEqual([])
    expect(textOf(plans)).toContain(lang === "en" ? "Its prices come with the apps." : "Harganya hadir bersama aplikasinya.")
  })
})

describe("words that no other check reads", () => {
  // A boast in one of these lines, another licence, an older kernel, a command that is not built or a claim in one
  // language only passed every check before. The lines are written out here on purpose: a change to one is a decision.
  const footer = (lang: "en" | "id") => /<footer[\s\S]*?<\/footer>/.exec(page(lang, "home").html)![0]
  const first = (html: string, pattern: RegExp) => textOf(pattern.exec(html)?.[1] ?? "").trim()

  it("holds the headline of the home page, the line of the social card and the two lines of the footer", () => {
    const h1 = /<h1\b[^>]*>([\s\S]*?)<\/h1>/
    expect(first(page("en", "home").html, h1)).toBe("The per-program firewall for you and your AI agents")
    expect(first(page("id", "home").html, h1)).toBe("Firewall per program untuk Anda dan agen AI Anda")
    expect(CARD).toEqual({ en: "The per-program firewall for you and your AI agents", id: "Firewall per program untuk Anda dan agen AI Anda" })
    const about = /<div class="foot-brand">[\s\S]*?<p class="t-small">([\s\S]*?)<\/p>/
    expect(first(footer("en"), about)).toBe("A per-program firewall from the command line, for your own computer and the AI agents you run on it.")
    expect(first(footer("id"), about)).toBe("Firewall per program dari command line, untuk komputer Anda sendiri dan agen AI yang Anda jalankan di dalamnya.")
    const legal = /<div class="foot-bottom"><span class="t-small">([\s\S]*?)<\/span>/
    expect(first(footer("en"), legal)).toBe(`© 2026 ${LEGAL_ENTITY}. The command line is free software under AGPL-3.0, © ${CLI_HOLDER}. Product names and logos are trademarks of their owners.`)
    expect(first(footer("id"), legal)).toBe(`© 2026 ${LEGAL_ENTITY}. Command line-nya perangkat lunak bebas di bawah AGPL-3.0, © ${CLI_HOLDER}. Nama dan logo produk adalah merek dagang pemiliknya.`)
  })

  it.each(PAGES)("names the same licences in both languages (%s)", (name) => {
    const licences = (lang: "en" | "id") => (textOf(page(lang, name).html).match(/\bA?GPL(?:v?-?\d+(?:\.\d+)*(?:-only)?)?|\bApache(?:-\d+(?:\.\d+)*)?|\bMIT\b|\bBSD\b|\bMPL\b/g) ?? []).sort()
    expect(licences("en")).toContain("AGPL-3.0")
    expect(licences("id")).toEqual(licences("en"))
  })

  it("names one oldest kernel, the one the README of the release names, in the badge too", () => {
    // test/claims.ts holds "Linux 5.9 or later" to that README.
    const oldest = SITE.flatMap((p) => [...textOf(p.html).matchAll(/Linux (\d+\.\d+) (?:(?:and|or) later|(?:dan|atau) yang lebih baru)/g)].map((m) => m[1]))
    expect(oldest.length).toBeGreaterThanOrEqual(6)
    expect(new Set(oldest)).toEqual(new Set(["5.9"]))
    for (const lang of LANGS) {
      const sensor = elementsWith(page(lang, "home").html, "id").find((e) => e.value === "sensor")?.inner ?? ""
      expect(textOf(sensor)).toContain(lang === "en" ? "Linux 5.9 and later" : "Linux 5.9 dan yang lebih baru")
    }
  })

  it.each(SITE.map((p) => [p.path, p] as const))("names a command that is not built only beside Coming soon, in running text too (%s)", (_path, p) => {
    for (const s of sentencesOf(textOf(withoutSoonBlocks(p.html).replace(/<pre\b[\s\S]*?<\/pre>/g, "")))) {
      for (const m of s.matchAll(/\bzoyya ((?:[a-z][a-z-]*)(?: [a-z][a-z-]*){0,3})/g)) {
        const command = commandOf(m[1])
        if (command && !s.includes(SOON[p.lang])) expect(CLI.built, `${p.path}: ${s}`).toContain(command)
      }
    }
  })

  it.each(PAGES)("says as many sentences in Indonesian as in English, line by line, so no claim stands in one language only (%s)", (name) => {
    const lines = (lang: "en" | "id") => textOf(page(lang, name).html).split("\n")
    const [en, id] = [lines("en"), lines("id")]
    expect(id).toHaveLength(en.length)
    en.forEach((line, n) => expect(sentencesOf(id[n]).length, `${line} | ${id[n]}`).toBe(sentencesOf(line).length))
  })
})

describe("the illustration and truth fixes of 2026-12-22", () => {
  it.each(LANGS)("labels the question of the hero picture Coming soon, and shows seen, logged and denied by a rule as working (%s)", (lang) => {
    const home = page(lang, "home").html
    const chip = (name: string) => elementsWith(home, "data-chip").find((c) => c.value === name)?.inner ?? ""
    expect(textOf(chip("ask"))).toContain(SOON[lang])
    expect(textOf(chip("deny"))).not.toContain(SOON[lang])
    expect(textOf(chip("deny"))).toMatch(lang === "en" ? /denied by a rule/ : /ditolak aturan/)
    expect(textOf(chip("seen"))).not.toContain(SOON[lang])
    expect(textOf(chip("seen"))).toMatch(lang === "en" ? /seen, logged/ : /terlihat, tercatat/)
    expect(textOf(chip("seen"))).not.toMatch(/allowed|diizinkan/)
  })

  it("draws the sensor without a red line or a ban sign: it only sees and logs", () => {
    expect(ART.sensor.svg).not.toContain("var(--deny)")
    expect(ART.sensor.svg).not.toContain("var(--ok)")
    // the old web glyph: an ellipse crossed by one line, which read as a ban sign
    expect(ART.sensor.svg).not.toMatch(/rx="8" ry="4\.6"/)
  })

  it("gives every firewall of the compare picture its gate, and the Z of zoyya only to zoyya's", () => {
    // zoyya's gate carries the Z (four strokes in --z-mark); the other two firewalls get a gate of their own,
    // neutral, with no mark: the picture must not draw the other two as zoyya installations.
    expect(ART.compare.svg.match(/stroke="var\(--z-mark\)"/g)?.length).toBe(4)
    expect(ART.compare.svg.match(/data-gate="neutral"/g)?.length).toBe(2)
  })

  it.each(LANGS)("shows the rule file block as built, with no Coming soon label (%s)", (lang) => {
    const home = page(lang, "home").html
    const at = home.indexOf("/etc/zoyya/rules.toml")
    expect(textOf(home.slice(at, home.indexOf("<pre", at)))).not.toContain(SOON[lang])
  })
})

describe("the newcomer walk of 2026-12-29", () => {
  it.each(LANGS)("takes the from-source card to a running service: both programs into one folder, the install from there (%s)", (lang) => {
    // Seen: "make gate builds the command line; go build builds the service", and nothing after go build. service install
    // copies the zoyya that runs and the zoyyad beside it (internal/service/files_unix.go, readArchive).
    const block = elementsWith(page(lang, "download").html, "id").find((e) => e.value === "src-cmd")?.inner ?? ""
    const lines = textOf(block).split("\n").map((l) => l.trim()).filter(Boolean)
    expect(lines[0]).toBe(`$ git clone --branch ${RELEASE_TAG} ${REPO_URL}`)
    const folders = lines.map((l) => /^\$ go build -o (\S+)\/(zoyyad?) \.\/cmd\/\2$/.exec(l)).filter((m): m is RegExpExecArray => m !== null)
    expect(folders.map((m) => m[2]).sort()).toEqual(["zoyya", "zoyyad"])
    expect(new Set(folders.map((m) => m[1])).size).toBe(1)
    expect(lines).toContain(`$ sudo ./${folders[0][1]}/zoyya service install`)
    // service install refuses a folder or a program that its group may write, which a umask of 002 makes of all three.
    const [close, build, install] = [`$ chmod go-w . ${folders[0][1]} ${folders[0][1]}/*`, folders.at(-1)![0], `$ sudo ./${folders[0][1]}/zoyya service install`].map((l) => lines.indexOf(l))
    expect(close).toBeGreaterThan(build)
    expect(close).toBeLessThan(install)
    expect(lines.at(-1)).toBe("$ zoyya status")
    expect(textOf(page(lang, "download").html)).not.toContain("make gate")
  })

  it.each(LANGS)("says of polkit that 125 is the oldest version, not that two versions work (%s)", (lang) => {
    const needs = textOf(elementsWith(page(lang, "download").html, "id").find((e) => e.value === "needs")?.inner ?? "")
    expect(needs).toContain(lang === "en" ? "systemd, and polkit 125 or newer" : "systemd, dan polkit 125 atau yang lebih baru")
    expect(needs).not.toMatch(/125 (or|atau) 126/)
  })

  it.each(LANGS)("links each source of the compare page, in the sentence that names it (%s)", (lang) => {
    // Seen: "Plain text, no links."
    const note = elementsWith(page(lang, "compare").html, "data-sources")[0]?.inner ?? ""
    // the six pages the note names, in its order, each a link of its own (the addresses stay on the compare page)
    expect(attrs(note, "href")).toEqual(Object.values(SOURCES))
    expect(new Set(attrs(note, "href")).size).toBe(6)
    expect(textOf(note)).toContain(lang === "en" ? "Read on 2026-11-25 and 2026-12-14." : "Dibaca pada 2026-11-25 dan 2026-12-14.")
  })

  it("links the release history from every page: the list of releases and the changelog of the release offered", () => {
    // Seen: no link to a changelog or the release list, only to the one tag.
    for (const p of SITE) {
      const footer = /<footer[\s\S]*?<\/footer>/.exec(p.html)?.[0] ?? ""
      expect(attrs(footer, "href"), p.path).toEqual(expect.arrayContaining([RELEASES_URL, CHANGELOG_URL]))
    }
    expect(RELEASES_URL).toBe("https://github.com/sgnd/zoyya/releases")
    expect(CHANGELOG_URL).toBe(`https://github.com/sgnd/zoyya/blob/${RELEASE_TAG}/CHANGELOG.md`)
  })

  it("describes each page in Indonesian with what the English says: the agents too", () => {
    // Seen: the English home description ends "and the agents you run on it", the Indonesian one dropped them.
    for (const name of PAGES) {
      const { en, id } = PAGE_META[name]
      expect(/\bagen\b/.test(id.description), name).toBe(/\bagents?\b/.test(en.description))
    }
    expect(PAGE_META.home.id.description).toContain("untuk komputer Anda dan agen di sana")
  })
})
