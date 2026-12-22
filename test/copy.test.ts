import { describe, expect, it } from "vitest"
import { CHECKED_COMMIT, CHECKED_COMMIT_FULL, COPY, LANGS, SESSION } from "../lib/landing/copy"
import { COMING_ROWS, FAQ_ROWS, OTHER_SYSTEMS, PLAN_ROWS, SOON, SYSTEMS, WORKS_ROWS } from "./facts"
import { leaves, sentences, shape } from "./support"

describe("copy", () => {
  it("has the same shape in English and Indonesian", () => {
    expect(shape("id")).toEqual(shape("en"))
  })

  it.each(LANGS)("has no em dash or en dash (%s)", (lang) => {
    for (const [path, value] of leaves(COPY[lang])) expect(value, `${lang} ${path}`).not.toMatch(/[\u2013\u2014]/)
  })

  it.each(LANGS)("leaves no stray backtick (%s)", (lang) => {
    for (const [path, value] of leaves(COPY[lang])) expect((value.match(/`/g) ?? []).length % 2, `${lang} ${path}`).toBe(0)
  })

  it("names its own language and the other one", () => {
    expect(COPY.en.htmlLang).toBe("en")
    expect(COPY.id.htmlLang).toBe("id")
    expect(COPY.en.header.otherLanguage).toEqual({ label: "Bahasa Indonesia", lang: "id" })
    expect(COPY.id.header.otherLanguage).toEqual({ label: "English", lang: "en" })
  })

  it("says in both languages which commit it was checked against", () => {
    expect(CHECKED_COMMIT).toMatch(/^[0-9a-f]{7}$/)
    expect(CHECKED_COMMIT_FULL.startsWith(CHECKED_COMMIT)).toBe(true)
    for (const lang of LANGS) {
      expect(COPY[lang].hero.sessionNote).toContain(CHECKED_COMMIT)
      expect(COPY[lang].today.lede).toContain(CHECKED_COMMIT)
    }
  })

  it("starts no sentence with the product name, which is written in lower case", () => {
    for (const lang of LANGS) {
      for (const [path, value] of leaves(COPY[lang])) {
        // A title, a heading and a label are names, not sentences: only text that ends like one is read.
        if (!/[.!?]$/.test(value)) continue
        expect(value, `${lang} ${path}`).not.toMatch(/(^|[.!?] )zoyya\b/)
      }
    }
  })

  it("keeps the descriptions to a length a search result shows", () => {
    for (const lang of LANGS) {
      expect(COPY[lang].meta.description.length).toBeLessThanOrEqual(165)
      expect(COPY[lang].meta.title.length).toBeLessThanOrEqual(70)
    }
  })
})

/**
 * zoyya is a firewall that records today and decides later, and a firewall page that says
 * "protects" or "blocks" before a line of it does is the worst thing this page could do. These
 * tests read the words of a claim. They cannot read meaning: a promise phrased with none of these
 * words passes. The copy was read by a person for what they cannot see (the review text says so).
 */
describe("the page promises nothing that does not work", () => {
  const CLAIM = {
    en: /\b(protect\w*|secur(e|es|ed|ity)|safe|safely|safety|guarantee\w*|prevent\w*|block(s|ed|ing)?|stop(s|ped)?|shield\w*|defen[cs]e\w*|defend\w*|detect\w*|catch(es)?|keeps? you|keeps? your|complete\w*|comprehensive|100%|bulletproof|military|enterprise[- ]grade)\b/i,
    id: /\b(melindungi|perlindungan|terlindungi|aman|mengamankan|keamanan|menjamin|jaminan|mencegah|memblokir|menahan|menghentikan|menangkal|mendeteksi|lengkap|menyeluruh|100%|antipeluru)\b/i,
  } as const
  const ALLOWED = [
    /security policy/gi,
    /kebijakan keamanan/gi,
    /security problem/gi,
    /masalah keamanan/gi,
    /private reporting/gi,
  ]
  const BUZZ = /\b(seamless\w*|powerful|revolutionary|cutting[- ]edge|next[- ]generation|effortless\w*|supercharge\w*|ai[- ]powered|game[- ]changer|world[- ]class)\b|revolusioner|canggih|terdepan|inovatif/i

  it.each(LANGS)("uses none of the words of a protection or detection claim (%s)", (lang) => {
    for (const [path, value] of leaves(COPY[lang])) {
      if (path.startsWith("footer.") || path.startsWith("header.")) continue
      for (const sentence of sentences(value)) {
        expect(ALLOWED.reduce((text, rule) => text.replace(rule, ""), sentence), `${lang} ${path}`).not.toMatch(CLAIM[lang])
      }
    }
  })

  it.each(LANGS)("uses no marketing buzzword (%s)", (lang) => {
    for (const [path, value] of leaves(COPY[lang])) expect(value, `${lang} ${path}`).not.toMatch(BUZZ)
  })

  it("says in both languages, first under Coming soon, that every connection goes through until rules work", () => {
    expect(COPY.en.today.missing.items[0].body).toMatch(/Until then, every connection goes through\.$/)
    expect(COPY.id.today.missing.items[0].body).toMatch(/Sampai saat itu, setiap sambungan tetap diteruskan\.$/)
  })
})

/**
 * The product is shown as it is meant to be, in the present tense, and a part that is not built yet
 * carries a "Coming soon" label (owner's rule, 2026-12-22). The page never calls itself early, a
 * skeleton or a plan, and never says that deciding or installing works.
 */
describe("the page shows the product as ready, with Coming soon on what is not built", () => {
  const values = (lang: "en" | "id") => leaves(COPY[lang]).filter(([path]) => !path.endsWith(".href"))

  /** The one sentence of the hero that names what is coming. */
  const heroSoon = (lang: "en" | "id") => sentences(COPY[lang].hero.sub).filter((sentence) => sentence.startsWith(`${SOON[lang]}:`))

  /** Is this sentence, at this path, about a part the page labels Coming soon? */
  function labelled(lang: "en" | "id", path: string, sentence: string) {
    if (path.startsWith("today.missing.")) return true
    const row = /^plan\.rows\.(\d+)\./.exec(path)
    if (row) return COPY[lang].plan.rows[Number(row[1])].title.endsWith(` · ${SOON[lang]}`)
    return path === "hero.sub" && heroSoon(lang).includes(sentence)
  }

  it.each(LANGS)("uses no word of an unfinished product: early, skeleton, plan, being built (%s)", (lang) => {
    const UNFINISHED =
      /\b(early|skeleton|in development|design stage|plan|planned|roadmap|meant to|being built|not built|not work\w*|nothing to install|no date)\b|tahap awal|masih awal|kerangka|rencana|dirancang untuk|sedang dibangun|belum dibangun|belum berfungsi|belum ada yang bisa dipasang/i
    for (const [path, value] of values(lang)) expect(value, `${lang} ${path}`).not.toMatch(UNFINISHED)
  })

  it.each(LANGS)("writes Coming soon only as a label: the column title, a plan row title, the one hero sentence (%s)", (lang) => {
    const places = values(lang)
      .filter(([, value]) => new RegExp(SOON[lang], "i").test(value))
      .map(([path]) => path)
    const rows = COPY[lang].plan.rows.flatMap((row, index) => (row.title.endsWith(` · ${SOON[lang]}`) ? [`plan.rows.${index}.title`] : []))
    expect(places.sort()).toEqual(["hero.sub", "today.missing.title", ...rows].sort())
    expect(COPY[lang].today.missing.title).toBe(SOON[lang])
    expect(heroSoon(lang)).toHaveLength(1)
    // The other language's label never shows up.
    const other = lang === "en" ? SOON.id : SOON.en
    for (const [path, value] of values(lang)) expect(value, `${lang} ${path}`).not.toContain(other)
  })

  it.each(LANGS)("labels Coming soon exactly the plan rows that are not built (%s)", (lang) => {
    expect(COPY[lang].plan.rows.map((row) => row.title.endsWith(` · ${SOON[lang]}`))).toEqual(PLAN_ROWS.map((row) => Boolean(row.soon)))
  })

  it.each(LANGS)("says allow, deny, ask or block only of a part labelled Coming soon (%s)", (lang) => {
    const DECIDE = {
      en: /\b(allow\w*|deny|denies|denied|ask\w*|block\w*|enforc\w*|decid\w*)\b/i,
      id: /izinkan|mengizinkan|tolak|menolak|tanya|menanyakan|blokir|memblokir|putuskan|memutuskan/i,
    } as const
    for (const [path, value] of values(lang)) {
      if (path.startsWith("footer.") || path.startsWith("header.") || path.startsWith("faq.")) continue
      for (const sentence of sentences(value)) {
        if (DECIDE[lang].test(sentence)) expect(labelled(lang, path, sentence), `${lang} ${path}: ${sentence}`).toBe(true)
      }
    }
  })

  it.each(LANGS)("says that a person can see, show or list connections only of a part labelled Coming soon (%s)", (lang) => {
    // The service records connections today; no command shows them yet (`zoyya connection list` is NOT_BUILT).
    const SHOW = {
      en: /\b(see|sees|seen|seeing|show\w*|list\w*|view\w*|watch\w*)\b/i,
      id: /\b(lihat|melihat|dilihat|menampilkan\w*|tampilkan|ditampilkan|pantau|memantau)\b/i,
    } as const
    const CONNECTION = { en: /\bconnect\w*/i, id: /sambungan|tersambung/i } as const
    for (const [path, value] of values(lang)) {
      if (path.startsWith("footer.") || path.startsWith("header.") || path.startsWith("faq.")) continue
      for (const sentence of sentences(value)) {
        if (SHOW[lang].test(sentence) && CONNECTION[lang].test(sentence)) expect(labelled(lang, path, sentence), `${lang} ${path}: ${sentence}`).toBe(true)
      }
    }
  })

  it.each(LANGS)("mentions a release, an installer or a package only under Coming soon (%s)", (lang) => {
    const INSTALL = /\b(install\w*|download\w*|release|packages?|brew|apt|winget|snap|pasang|dipasang|pemasang|unduh\w*|rilis|paket)\b/i
    for (const [path, value] of values(lang)) {
      if (path.startsWith("footer.")) continue
      for (const sentence of sentences(value)) {
        if (INSTALL.test(sentence)) expect(path, `${lang} ${path}: ${sentence}`).toMatch(/^today\.missing\./)
      }
    }
  })
})

describe("what the page says about the public repository", () => {
  // test/facts.ts holds each sentence a second time, with the words of the repository that say it
  // (test/cli-source.test.ts finds them in the checkout). The page has to match word for word, so a
  // sentence that is added or changed is read against the repository before it can stay.
  it.each(LANGS)("has the plan rows of the README and no other (%s)", (lang) => {
    expect(COPY[lang].plan.rows).toEqual(PLAN_ROWS.map((row) => row[lang]))
  })

  it.each(LANGS)("has the list of what works today, and no other (%s)", (lang) => {
    expect(COPY[lang].today.exists.items).toEqual(WORKS_ROWS.map((row) => row[lang]))
  })

  it.each(LANGS)("has the list of what is coming soon, and no other (%s)", (lang) => {
    expect(COPY[lang].today.missing.items).toEqual(COMING_ROWS.map((row) => row[lang]))
  })

  it.each(LANGS)("has the answers of the questions block, and no other (%s)", (lang) => {
    expect(COPY[lang].faq.items).toEqual(FAQ_ROWS.map((row) => row[lang]))
  })

  it.each(LANGS)("names no product the repository does not hold: paid code is mentioned only to say it stays out (%s)", (lang) => {
    const PRODUCT = /\b(paid|apps?|hosted|beta|pricing)\b|berbayar|aplikasi|layanan daring/i
    const ALLOWED = ["Paid code never enters the repository.", "Kode berbayar tidak pernah masuk ke repositori."]
    for (const [path, value] of leaves(COPY[lang])) {
      if (path.startsWith("footer.")) continue
      for (const sentence of sentences(value)) {
        if (PRODUCT.test(sentence)) expect(ALLOWED, `${lang} ${path}: ${sentence}`).toContain(sentence)
      }
    }
  })

  it.each(LANGS)("names the three systems of the README and no other, in the description and in the plan (%s)", (lang) => {
    for (const system of SYSTEMS) {
      expect(COPY[lang].meta.description, `${lang} description`).toContain(system)
      expect(COPY[lang].plan.rows.map((row) => row.body).join(" "), `${lang} plan`).toContain(system)
    }
    for (const [path, value] of leaves(COPY[lang])) expect(value, `${lang} ${path}`).not.toMatch(OTHER_SYSTEMS)
  })

  it.each(LANGS)("says nothing about a limit or a coverage the repository does not state (%s)", (lang) => {
    // These were on an earlier page: an administrator can switch it off, it is not antivirus, coverage differs by system.
    const SOFT = /administrator|antivirus|malware|coverage|cakupan|hak istimewa|mematikan/i
    for (const [path, value] of leaves(COPY[lang])) expect(value, `${lang} ${path}`).not.toMatch(SOFT)
  })
})

describe("what the page does not offer, because none of it exists", () => {
  const ALL = (lang: "en" | "id") => leaves(COPY[lang]).filter(([path]) => !path.startsWith("footer."))

  it.each(LANGS)("has no date, no version and no price (%s)", (lang) => {
    for (const [path, value] of ALL(lang)) {
      expect(value, `${lang} ${path}`).not.toMatch(/\b20\d\d\b|\bv\d+\.\d+|\bRp\s?\d|\$\d|\bUSD\b|\bper (month|year)\b|\bper bulan\b|\bper tahun\b/i)
    }
  })

  it.each(LANGS)("has no waitlist and no sign-up (%s)", (lang) => {
    for (const [path, value] of ALL(lang)) {
      expect(value, `${lang} ${path}`).not.toMatch(/wait ?list|daftar tunggu|sign[ -]?up|subscribe|newsletter|early access|akses awal|notify me|beritahu saya/i)
    }
  })

  it("shows no command in the copy: the one session is SESSION, read from the repository", () => {
    for (const lang of LANGS) {
      for (const [path, value] of ALL(lang)) {
        // A backtick pair holds a file, a folder or a printed line; none holds a command a person would type to use it.
        for (const m of value.matchAll(/`([^`]+)`/g)) {
          expect(m[1], `${lang} ${path}`).not.toMatch(/^(zoyya |\.\/|git |make |go )/)
        }
      }
    }
  })
})

describe("the numbers on the page", () => {
  // A number on the page is one the repository states, never a made-up one: the licence version.
  // A commit is hexadecimal and never a bare number.
  const ALLOWED_NUMBERS = new Set(["3.0"])

  it.each(LANGS)("are the licence version, and nothing else (%s)", (lang) => {
    for (const [path, value] of leaves(COPY[lang])) {
      if (path.startsWith("footer.")) continue
      for (const match of value.matchAll(/(?<![\w.-])\d+(?:\.\d+)?(?![\w-])/g)) {
        expect(ALLOWED_NUMBERS.has(match[0]), `${lang} ${path}: ${match[0]}`).toBe(true)
      }
    }
  })
})

describe("the terminal session", () => {
  it("is the run that the repository answers with, in that order", () => {
    expect(SESSION.filter((line) => line.kind === "cmd").map((line) => line.text)).toEqual([
      "git clone https://github.com/sgnd/zoyya.git",
      "cd zoyya && make build",
      "./bin/zoyya --help",
    ])
    expect(SESSION.slice(-3)).toEqual([
      { kind: "out", text: "usage: zoyya <command> [flags]" },
      { kind: "out", text: "A per-program firewall and network monitor", key: true },
      { kind: "out", text: "..." },
    ])
    expect(SESSION.filter((line) => line.key)).toHaveLength(1)
  })

  it("is the line that the ledger shows under the sentence about the program", () => {
    const key = SESSION.find((line) => line.key)
    for (const lang of LANGS) expect(COPY[lang].today.exists.items[1].output).toBe(key?.text)
  })
})
