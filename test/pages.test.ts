import { readFileSync } from "node:fs"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import ErrorEn from "../app/(en)/error"
import ErrorId from "../app/(id)/error"
import { LandingPage } from "../components/features/landing/landing-page"
import { NotFoundPage } from "../components/features/landing/not-found-page"
import { COPY, LANGS, SESSION, type Lang } from "../lib/landing/copy"
import { leaves } from "./support"

const html = (lang: Lang) => renderToStaticMarkup(createElement(LandingPage, { lang }))
const attrs = (markup: string, name: string) => [...markup.matchAll(new RegExp(`${name}="([^"]*)"`, "g"))].map((m) => m[1])
const decode = (value: string) => value.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'")

describe("the landing page", () => {
  it.each(LANGS)("has one h1 and no skipped heading level (%s)", (lang) => {
    const markup = html(lang)
    expect(markup.match(/<h1[ >]/g)).toHaveLength(1)
    const levels = [...markup.matchAll(/<h([1-6])[ >]/g)].map((m) => Number(m[1]))
    expect(levels[0]).toBe(1)
    levels.forEach((level, index) => {
      if (index > 0) expect(level - levels[index - 1], `heading ${index}`).toBeLessThanOrEqual(1)
    })
  })

  it.each(LANGS)("has a section behind every link that points to one on the page (%s)", (lang) => {
    const markup = html(lang)
    const ids = new Set(attrs(markup, "id"))
    const targets = attrs(markup, "href").filter((href) => href.startsWith("#"))
    // The three header links, the three footer links and the hero button.
    expect(targets.length).toBeGreaterThanOrEqual(7)
    for (const target of targets) expect(ids.has(target.slice(1)), `${lang}: ${target}`).toBe(true)
  })

  it.each(LANGS)("has header items that jump to the sections of the page (%s)", (lang) => {
    const nav = new RegExp('<nav class="kl-nav"[^>]*>([\\s\\S]*?)</nav>').exec(html(lang))?.[1] ?? ""
    expect(attrs(nav, "href")).toEqual(["#today", "#plan", "#faq"])
    const labels = Object.values(COPY[lang].header.nav)
    for (const label of labels) expect(nav).toContain(`>${label}</a>`)
  })

  it.each(LANGS)("writes every aria-label in the language of the page (%s)", (lang) => {
    const markup = html(lang)
    const c = COPY[lang]
    const allowed = new Set([c.header.homeLabel, c.header.navLabel, c.header.themeToLight, c.header.themeToDark, c.hero.sessionLabel])
    const labels = attrs(markup, "aria-label").map(decode)
    expect(labels.length).toBeGreaterThanOrEqual(4)
    for (const label of labels) expect(allowed.has(label), `${lang}: ${label}`).toBe(true)
    // None of them is the English text on the Indonesian page.
    if (lang === "id") {
      const english = new Set(
        leaves(COPY.en)
          .map(([, value]) => value)
          .filter((value) => value !== COPY.id.header.otherLanguage.label),
      )
      for (const label of labels) expect(english.has(label), label).toBe(false)
    }
  })

  it.each(LANGS)("hides the $ prompt from assistive technology and has one for every command (%s)", (lang) => {
    const markup = html(lang)
    const prompts = markup.match(/<span class="kl-prompt"[^>]*>/g) ?? []
    expect(prompts).toHaveLength(SESSION.filter((line) => line.kind === "cmd").length)
    for (const tag of prompts) expect(tag).toContain('aria-hidden="true"')
    // The prompt is not in the text of the command: the line starts with the command itself.
    expect(markup).toContain('$ </span>git clone https://github.com/sgnd/zoyya.git')
  })

  it.each(LANGS)("shows the session line by line, with the line that matters set apart (%s)", (lang) => {
    const markup = html(lang)
    const out = SESSION.filter((line) => line.kind === "out")
    expect(markup.match(/<span class="kl-out[ "]/g)).toHaveLength(out.length)
    expect(markup.match(/<span class="kl-out kl-out--key">/g)).toHaveLength(1)
    expect(markup).toContain(`<span class="kl-out kl-out--key">${SESSION.find((line) => line.key)?.text}</span>`)
    // A line is one text node: nothing splits a command or a line of output.
    expect(markup).toContain('<span class="kl-line"><span class="kl-prompt" aria-hidden="true">$ </span>cd zoyya &amp;&amp; make build</span>')
  })

  it.each(LANGS)("puts the session in a box a keyboard can scroll, with a name (%s)", (lang) => {
    const markup = html(lang)
    expect(markup).toContain(`role="group" aria-label="${COPY[lang].hero.sessionLabel}"`)
    expect(markup).toMatch(/<pre class="kl-code kl-code--session" tabindex="0">/)
  })

  it.each(LANGS)("leaves no raw backtick on the page (%s)", (lang) => {
    expect(html(lang)).not.toContain("`")
  })

  it.each(LANGS)("sets the ledger of what exists apart from what does not, in text and not by colour (%s)", (lang) => {
    const markup = html(lang)
    expect(markup).toContain(`<h3>${COPY[lang].today.exists.title}</h3>`)
    expect(markup).toContain(`<h3>${COPY[lang].today.missing.title}</h3>`)
    expect(markup).toContain("kl-ledger__col--exists")
    expect(markup).toContain("kl-ledger__col--missing")
  })

  it.each(LANGS)("shows in the ledger the line the program prints, once, beside the sentence that talks about it (%s)", (lang) => {
    const markup = html(lang)
    const proof = markup.match(/<code class="kl-proof">([^<]*)<\/code>/g) ?? []
    expect(proof).toEqual([`<code class="kl-proof">${SESSION.find((line) => line.key)?.text}</code>`])
    // It stands inside the item of the program, after its sentence and before the next item.
    expect(markup).toMatch(new RegExp(`<dt>${COPY[lang].today.exists.items[1].title}</dt><dd>[^]*?<code class="kl-proof">[^]*?</dd></div>`))
  })

  it.each(LANGS)("is short: a hero, what exists, the plan and the questions, and nothing after them (%s)", (lang) => {
    const markup = html(lang)
    const main = /<main[^>]*>([\s\S]*)<\/main>/.exec(markup)?.[1] ?? ""
    expect(main.match(/<section\b/g)).toHaveLength(4)
    expect(attrs(main, "id").sort()).toEqual(["faq", "plan", "today"])
    expect(main.match(/<dt>/g)).toHaveLength(
      COPY[lang].today.exists.items.length + COPY[lang].today.missing.items.length + COPY[lang].faq.items.length,
    )
    expect(COPY[lang].faq.items).toHaveLength(3)
    // The page ends on the questions, then the footer: no closing band.
    expect(markup).not.toContain("kl-band")
    expect(markup.indexOf('id="faq"')).toBeGreaterThan(markup.indexOf('id="plan"'))
  })

  it.each(LANGS)("gives every link a name, and every link to another page the language it is in (%s)", (lang) => {
    const markup = html(lang)
    for (const m of markup.matchAll(/<a ([^>]*)>([\s\S]*?)<\/a>/g)) {
      const text = m[2].replace(/<[^>]*>/g, "").trim()
      expect(text.length > 0 || /aria-label="[^"]+"/.test(m[1]), `an unnamed link: ${m[1]}`).toBe(true)
    }
    const other = COPY[lang].header.otherLanguage
    // React writes the attribute as hrefLang; HTML does not care about the case.
    expect(markup).toMatch(new RegExp(`<a href="${other.lang === "id" ? "/id" : "/"}" hreflang="${other.lang}" lang="${other.lang}"`, "i"))
  })

  it("has the switch to the other theme as a button with a name", () => {
    for (const lang of LANGS) {
      const button = /<button[^>]*kl-iconbtn[^>]*>/.exec(html(lang))?.[0] ?? ""
      expect(button).toContain('type="button"')
      expect(button).toContain("aria-label=")
    }
  })

  it("uses plain anchors, so a click between / and /id is a full page load", () => {
    expect(readFileSync("components/features/landing/landing-page.tsx", "utf8")).not.toMatch(/from "next\/link"/)
  })

  it("has no sign-in, no price, no form and no email field, because there is none", () => {
    for (const lang of LANGS) {
      const markup = html(lang)
      expect(markup).not.toMatch(/<form|<input|<textarea|<select/i)
      // The only mail link is the contact address in the footer.
      expect(attrs(markup, "href").filter((href) => href.startsWith("mailto:"))).toEqual(["mailto:hi@efolusi.com"])
      // No link or button leads to an account or a price. (The FAQ says in words that there is no sign-in.)
      const labels = [...markup.matchAll(/<(a|button)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => m[2].replace(/<[^>]*>/g, "")).join("\n")
      expect(labels).not.toMatch(/\bsign[ -]?(in|up)\b|\bpricing\b|\bprices?\b|\bharga\b|\bbuat akun\b|\bmasuk\b|\bakun\b/i)
      expect(attrs(markup, "href").join("\n")).not.toMatch(/my\.efolusi\.com|sso\.efolusi\.com|pricing|\/login|\/signin/i)
    }
  })

  it("writes every style in a stylesheet: no style attribute, no inline <style>, no inline handler", () => {
    for (const lang of LANGS) {
      const markup = html(lang)
      expect(markup).not.toMatch(/<[a-z][^>]*\sstyle="/)
      expect(markup).not.toMatch(/<style\b/)
      expect(markup).not.toMatch(/<[a-z][^>]*\son[a-z]+="/)
    }
  })
})

describe("no source file writes a style attribute", () => {
  // The Content-Security-Policy has `style-src 'self'`: a style attribute in the HTML is refused. The
  // social card (lib/landing/og-card.tsx) is drawn to a PNG and never reaches the browser as HTML.
  const FILES = [
    "app/global-error.tsx",
    "app/global-not-found.tsx",
    "components/features/landing/error-body.tsx",
    "components/features/landing/landing-page.tsx",
    "components/features/landing/landing-theme-toggle.tsx",
    "components/features/landing/not-found-page.tsx",
    "components/features/landing/words.tsx",
    "components/shared/app-providers.tsx",
    "components/shared/brand-mark.tsx",
    "components/shared/root-document.tsx",
    "components/shared/theme-provider.tsx",
  ]

  it.each(FILES)("%s has no style prop and no <style>", (file) => {
    // Comments are not code: they may name what the file avoids.
    const source = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")
    expect(source).not.toMatch(/\bstyle=\{|<style\b|dangerouslySetInnerHTML=\{\{ __html: `/)
  })

  it("lists every component file, so a new one is not skipped", async () => {
    const { readdirSync } = await import("node:fs")
    const all = ["components/features/landing", "components/shared"].flatMap((dir) =>
      readdirSync(dir)
        .filter((name) => name.endsWith(".tsx"))
        .map((name) => `${dir}/${name}`),
    )
    for (const file of all) expect(FILES, file).toContain(file)
  })
})

describe("the 404", () => {
  it("is in English first and Indonesian second, marked with its language", () => {
    const markup = renderToStaticMarkup(createElement(NotFoundPage))
    expect(markup).toContain(COPY.en.notFound.title)
    expect(markup).toContain(`<section class="kl-notice" lang="id">`)
    expect(markup).toContain(COPY.id.notFound.title)
    expect(markup).toContain('href="/"')
    expect(markup).toContain('href="/id"')
  })
})

describe("the error boundary of each language", () => {
  it.each([
    ["en", ErrorEn],
    ["id", ErrorId],
  ] as const)("says its message in its own language (%s)", (lang, Boundary) => {
    const markup = renderToStaticMarkup(createElement(Boundary, { error: new Error("x"), reset: () => {} }))
    expect(markup).toContain(COPY[lang].errors.title)
    expect(markup).toContain(COPY[lang].errors.retry)
    expect(markup).toContain(COPY[lang].errors.reload)
    const other: Lang = lang === "en" ? "id" : "en"
    expect(markup).not.toContain(COPY[other].errors.title)
  })

  it("exists in each language group, so /id does not fall to the global one", () => {
    expect(readFileSync("app/(en)/error.tsx", "utf8")).toContain('lang="en"')
    expect(readFileSync("app/(id)/error.tsx", "utf8")).toContain('lang="id"')
  })

  it("has a global error screen that takes its few rules from a linked file", () => {
    expect(readFileSync("app/global-error.tsx", "utf8")).toContain('import "./global-error.css"')
  })
})
