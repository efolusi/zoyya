import type { Lang } from "../lib/landing/copy"

/**
 * The sentences of the page that describe the public repository, written out a second time, each
 * with the words of the repository that say it. test/copy.test.ts holds the copy to these
 * sentences word for word, so a sentence added or changed on the page fails there until it is read
 * against the repository; test/cli-source.test.ts finds each `source` text in the files of the
 * checkout at CHECKED_COMMIT, so a sentence the repository does not say cannot stay.
 *
 * A change to one of these sentences is a change to a claim: read the file named in `source`, then
 * change both places.
 */

export type Source = { file: string; text: string }
export type Text = { title: string; body: string }
export type Fact = { en: Text; id: Text; source: readonly Source[] }

/** What the plan promises. Each row is a line of the repository's README, in other words. */
export const PLAN_ROWS: readonly Fact[] = [
  {
    en: { title: "See every connection", body: "Which program connects to which host, on which port and protocol, on your own machine." },
    id: { title: "Lihat setiap sambungan", body: "Program mana tersambung ke host mana, lewat port dan protokol apa, di komputer Anda sendiri." },
    source: [
      { file: "README.md", text: "Every connection is visible" },
      { file: "README.md", text: "Rules per program, host, port and protocol" },
      { file: "README.md", text: "for your own Mac, Linux or Windows machine" },
    ],
  },
  {
    en: {
      title: "Decide each one",
      body: "Allow, deny or ask, per program and per host, port or protocol. A connection that no rule covers is meant to wait for your answer.",
    },
    id: {
      title: "Putuskan satu per satu",
      body: "Izinkan, tolak, atau tanya, per program dan per host, port, atau protokol. Sambungan yang tidak diatur oleh aturan mana pun dirancang untuk menunggu jawaban Anda.",
    },
    source: [
      { file: "README.md", text: "allow, deny or ask for each one" },
      { file: "README.md", text: "unknown ones wait for your answer" },
    ],
  },
  {
    en: { title: "The same for people and agents", body: "One command line for a person and for an AI agent, with stable JSON output." },
    id: { title: "Sama untuk orang dan agen", body: "Satu baris perintah untuk orang dan untuk agen AI, dengan keluaran JSON yang stabil." },
    source: [{ file: "README.md", text: "The same commands for a person and for an AI agent, with a stable JSON output" }],
  },
  {
    en: { title: "Three systems, one tool", body: "macOS, Linux and Windows, as the same command line." },
    id: { title: "Tiga sistem, satu alat", body: "macOS, Linux, dan Windows, sebagai baris perintah yang sama." },
    source: [{ file: "README.md", text: "Mac, Linux or Windows machine" }],
  },
]

/**
 * The first item of what exists: the Go project and its gate. The steps in brackets are the `gate:`
 * line of the Makefile; test/cli-source.test.ts derives them from the checkout, this pin keeps them
 * from changing on a machine that has none.
 */
export const GO_PROJECT: Record<Lang, Text> = {
  en: {
    title: "A Go project",
    body: "A Go module and one entry point, `cmd/zoyya`, with a test gate (format, vet, tests, build) that runs on every change.",
  },
  id: {
    title: "Proyek Go",
    body: "Modul Go dan satu titik masuk, `cmd/zoyya`, dengan gerbang pengujian (format, vet, tes, build) yang berjalan pada setiap perubahan.",
  },
}

/** What the page says is not built. */
export const MISSING_ROWS: readonly Fact[] = [
  {
    en: { title: "Protection", body: "Nothing is protected today. Do not rely on it to block anything." },
    id: { title: "Perlindungan", body: "Belum ada yang terlindungi. Jangan mengandalkannya untuk memblokir apa pun." },
    source: [{ file: "README.md", text: "no working command yet" }],
  },
  {
    en: { title: "Any working command", body: "Nothing shows a connection, and nothing allows or denies one." },
    id: { title: "Perintah yang berfungsi", body: "Belum ada yang menampilkan sambungan, dan belum ada yang mengizinkan atau menolaknya." },
    source: [{ file: "README.md", text: "no working command yet" }],
  },
  {
    en: { title: "A release", body: "There is no tag, no installer, no package and no download." },
    id: { title: "Rilis", body: "Belum ada tag, pemasang, paket, ataupun unduhan." },
    // Nothing in the files says "no release": test/cli-source.test.ts checks that none of its files exists.
    source: [],
  },
]

/** The answers of the questions block. */
export const FAQ_ROWS: readonly { en: { q: string; a: string }; id: { q: string; a: string }; source: readonly Source[] }[] = [
  {
    en: {
      q: "Is it free?",
      a: "The command line is open source under AGPL-3.0, and a commercial licence is available on request. Paid code never enters the repository.",
    },
    id: {
      q: "Apakah gratis?",
      a: "Baris perintahnya bersumber terbuka di bawah AGPL-3.0, dan lisensi komersial tersedia atas permintaan. Kode berbayar tidak pernah masuk ke repositori.",
    },
    source: [
      { file: "README.md", text: "Open source" },
      { file: "COMMERCIAL-LICENSE.md", text: "a commercial licence is available" },
      { file: "AGENTS.md", text: "Paid code never enters this repository." },
    ],
  },
  {
    en: {
      q: "What does this site store on my device?",
      a: "It has no form, no sign-in and no cookies. The only thing it stores is your light or dark choice, in your browser.",
    },
    id: {
      q: "Apa yang disimpan situs ini di perangkat saya?",
      a: "Tidak ada formulir, tidak ada fitur masuk, dan tidak ada cookie. Satu-satunya yang disimpan adalah pilihan tema terang atau gelap, di peramban Anda.",
    },
    // About this site, not the repository: test/privacy.test.ts reads the source of the site.
    source: [],
  },
  {
    en: {
      q: "How do I follow along, or report a problem?",
      a: "The open issues on GitHub are the plan. For a security problem, use the private reporting that the security policy describes, not a public issue.",
    },
    id: {
      q: "Bagaimana mengikuti perkembangannya, atau melaporkan masalah?",
      a: "Isu yang terbuka di GitHub adalah rencananya. Untuk masalah keamanan, gunakan pelaporan privat yang dijelaskan di kebijakan keamanan, bukan isu publik.",
    },
    source: [
      { file: "README.md", text: "The planned work is in the [issues]" },
      { file: "SECURITY.md", text: "Do not open a public issue for a vulnerability." },
      { file: "SECURITY.md", text: "Use GitHub's private reporting" },
    ],
  },
]

/**
 * The steps of the gate, as the page names them in brackets after "test gate" / "gerbang pengujian".
 * test/cli-source.test.ts derives the list from the `gate:` line of the Makefile, so a step added
 * to or taken out of the gate fails here until the page says so too.
 */
export const GATE_STEP_WORDS: Record<Lang, Record<string, string>> = {
  en: { "fmt-check": "format", vet: "vet", test: "tests", build: "build" },
  id: { "fmt-check": "format", vet: "vet", test: "tes", build: "build" },
}

/** The systems the repository names. The page names no other. */
export const SYSTEMS = ["macOS", "Linux", "Windows"] as const

export const OTHER_SYSTEMS = /\b(FreeBSD|OpenBSD|NetBSD|BSD|Solaris|illumos|Android|iOS|iPadOS|ChromeOS|Chrome OS|Ubuntu|Debian|Fedora|Arch|NixOS|Raspberry|HarmonyOS|watchOS|tvOS)\b/i
