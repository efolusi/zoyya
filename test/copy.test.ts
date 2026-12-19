import { describe, expect, it } from "vitest"
import { CHECKED_COMMIT, CHECKED_COMMIT_FULL, COPY, LANGS, SESSION } from "../lib/landing/copy"
import { FAQ_ROWS, GO_PROJECT, MISSING_ROWS, OTHER_SYSTEMS, PLAN_ROWS, SYSTEMS } from "./facts"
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
 * zoyya is a firewall, and a firewall page that says "protects" before a line of it works is the
 * worst thing this page could do. These tests read the words of a claim. They cannot read meaning:
 * a promise phrased with none of these words passes, and a denial that uses one needs an entry in
 * DENIALS. The copy was read by a person for what they cannot see (the review text says so).
 */
describe("the page promises nothing that does not exist", () => {
  // The sentences that deny a claim. Each is the whole sentence, so a promise cannot hide in one.
  const DENIALS = [
    "Protection", // the title of the line below: it names what is missing
    "Perlindungan",
    "Nothing is protected today",
    "Do not rely on it to block anything.",
    "Belum ada yang terlindungi",
    "Jangan mengandalkannya untuk memblokir apa pun.",
    "Nothing shows a connection, and nothing allows or denies one.",
    "Belum ada yang menampilkan sambungan, dan belum ada yang mengizinkan atau menolaknya.",
  ]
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

  function claims(lang: "en" | "id") {
    const out: [string, string][] = []
    for (const [path, value] of leaves(COPY[lang])) {
      if (path.startsWith("footer.") || path.startsWith("header.")) continue
      for (const sentence of sentences(value)) {
        if (DENIALS.some((denial) => sentence.startsWith(denial.replace(/\.$/, "")))) continue
        out.push([path, ALLOWED.reduce((text, rule) => text.replace(rule, ""), sentence)])
      }
    }
    return out
  }

  it.each(LANGS)("uses none of the words of a protection or detection claim (%s)", (lang) => {
    for (const [path, sentence] of claims(lang)) expect(sentence, `${lang} ${path}`).not.toMatch(CLAIM[lang])
  })

  it.each(LANGS)("uses no marketing buzzword (%s)", (lang) => {
    for (const [path, value] of leaves(COPY[lang])) expect(value, `${lang} ${path}`).not.toMatch(BUZZ)
  })

  it("keeps the denials it relies on: each is a sentence of the copy, in the right language", () => {
    const all = (lang: "en" | "id") => leaves(COPY[lang]).flatMap(([, value]) => sentences(value))
    for (const denial of DENIALS) {
      const lang = /Belum|Jangan|Perlindungan/.test(denial) ? "id" : "en"
      expect(all(lang).some((sentence) => sentence.startsWith(denial.replace(/\.$/, ""))), denial).toBe(true)
    }
  })

  it("says in both languages, first in the list of what is not built, that nothing is protected today", () => {
    expect(COPY.en.today.missing.items[0]).toEqual({ title: "Protection", body: "Nothing is protected today. Do not rely on it to block anything." })
    expect(COPY.id.today.missing.items[0]).toEqual({
      title: "Perlindungan",
      body: "Belum ada yang terlindungi. Jangan mengandalkannya untuk memblokir apa pun.",
    })
  })

  it("describes the product in the plan form where it describes what it will do", () => {
    // The hero and the plan never use the present tense for a thing that does not work yet.
    expect(COPY.en.hero.sub).toContain("is meant to show")
    expect(COPY.id.hero.sub).toContain("dirancang untuk menunjukkan")
    expect(COPY.en.plan.lede).toContain("does not work yet")
    expect(COPY.id.plan.lede).toContain("belum berfungsi")
    expect(COPY.en.plan.title).toBe("What it is being built to do")
    expect(COPY.id.plan.title).toBe("Yang sedang dibangun")
  })

  it("says plainly, in both languages, that there is nothing to install and no release", () => {
    expect(COPY.en.hero.sub).toContain("there is nothing to install yet")
    expect(COPY.id.hero.sub).toContain("belum ada yang bisa dipasang")
    expect(COPY.en.today.missing.items.map((item) => item.title)).toContain("A release")
    expect(COPY.id.today.missing.items.map((item) => item.title)).toContain("Rilis")
  })
})

describe("what the page says about the public repository", () => {
  // test/facts.ts holds each sentence a second time, with the words of the repository that say it
  // (test/cli-source.test.ts finds them in the checkout). The page has to match word for word, so a
  // sentence that is added or changed is read against the repository before it can stay.
  it.each(LANGS)("has the plan rows of the README and no other (%s)", (lang) => {
    expect(COPY[lang].plan.rows).toEqual(PLAN_ROWS.map((row) => row[lang]))
  })

  it.each(LANGS)("describes the Go project and its gate as the Makefile does (%s)", (lang) => {
    expect(COPY[lang].today.exists.items[0]).toEqual(GO_PROJECT[lang])
  })

  it.each(LANGS)("has the list of what is not built, and no other (%s)", (lang) => {
    expect(COPY[lang].today.missing.items).toEqual(MISSING_ROWS.map((row) => row[lang]))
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

  it.each(LANGS)("has no waitlist, no sign-up, no coming-soon line (%s)", (lang) => {
    for (const [path, value] of ALL(lang)) {
      expect(value, `${lang} ${path}`).not.toMatch(/wait ?list|daftar tunggu|sign[ -]?up|subscribe|newsletter|coming soon|segera hadir|early access|akses awal|notify me|beritahu saya/i)
    }
  })

  it.each(LANGS)("mentions install, download or a package manager only to say there is none (%s)", (lang) => {
    const NEGATION = /\b(no|nothing|not|neither)\b|belum|tidak|bukan/i
    for (const [path, value] of ALL(lang)) {
      for (const sentence of sentences(value)) {
        if (/\b(install\w*|download\w*|brew|apt|winget|snap|pasang|dipasang|pemasang|unduh\w*)\b/i.test(sentence)) {
          expect(sentence, `${lang} ${path}`).toMatch(NEGATION)
        }
      }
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
  // A number on the page is one the repository states, never a made-up one: the exit code of the program
  // and the licence version. A commit is hexadecimal and never a bare number.
  const ALLOWED_NUMBERS = new Set(["1", "3.0"])

  it.each(LANGS)("are the exit code and the licence version, and nothing else (%s)", (lang) => {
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
      "./bin/zoyya; echo $?",
    ])
    expect(SESSION.at(-2)).toEqual({ kind: "out", text: "zoyya: not built yet", key: true })
    expect(SESSION.at(-1)).toEqual({ kind: "out", text: "1" })
    expect(SESSION.filter((line) => line.key)).toHaveLength(1)
  })

  it("is the line that the ledger shows under the sentence about the program", () => {
    const key = SESSION.find((line) => line.key)
    for (const lang of LANGS) expect(COPY[lang].today.exists.items[1].output).toBe(key?.text)
  })
})
