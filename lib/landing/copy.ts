/**
 * All text of the landing page, in English and Indonesian.
 *
 * COPY RULE: zoyya is a design with a project skeleton. The page says what the public repository
 * (the sgnd/zoyya repository, REPO_URL) holds at CHECKED_COMMIT, and describes everything else in
 * the plan form ("is being built to", "is meant to"), never as something that works. There is no
 * release and no tag, so the page names a commit, not a version. When the commit moves, the page
 * is read again against the new files, then CHECKED_COMMIT and the `ref:` of
 * .github/workflows/ci.yml move together (test/ci.test.ts keeps the two in step).
 * test/cli-source.test.ts reads the files at that commit in CI; locally it runs when
 * ZOYYA_CLI_DIR names a checkout.
 *
 * What the page does not say: no install line, no date for anything, no price, no sign-in, no
 * waitlist, no claim of protection, nothing about products the repository does not hold.
 * test/copy.test.ts fails on the words of such a claim, and test/facts.ts ties every sentence that
 * describes the repository (the plan, what is missing, the gate, what is free) to its README,
 * Makefile or AGENTS.md at CHECKED_COMMIT.
 *
 * Both languages share one type, so a missing key fails the type check.
 * Backticks in a string render as inline code (see Inline in
 * components/features/landing/words.tsx). A sentence does not start with the
 * product name: it is written in lower case, as the command is.
 */

import {
  CONTACT_EMAIL,
  EFOLUSI_URL,
  ISSUES_URL,
  LICENSE_URL,
  PLATFORM_PRIVACY_URL,
  PLATFORM_TERMS_URL,
  REPO_URL,
  SECURITY_URL,
} from "../addresses"

export type Lang = "en" | "id"

export const LANGS: readonly Lang[] = ["en", "id"]

export const PATHS: Record<Lang, string> = { en: "/", id: "/id" }

/** The commit of the command line whose files the page was checked against. */
export const CHECKED_COMMIT = "c356bff"

/** The full commit, which the `ref:` of ci.yml names. */
export const CHECKED_COMMIT_FULL = "c356bffe7f0895bd2d5fe745a45903903bb944c5"

/** A line of the terminal session: a command a person types, or what the machine printed. */
export type SessionLine = { kind: "cmd" | "out"; text: string; key?: true }

/**
 * A real run on a clone of the public repository at CHECKED_COMMIT: the clone, the build, the
 * program. The words are the machine's own, so they are the same in both languages;
 * test/cli-source.test.ts finds each of them in the files of the checkout. The clone's own
 * progress lines vary, so the session shows its first line and a "..." for the rest.
 */
export const SESSION: readonly SessionLine[] = [
  { kind: "cmd", text: "git clone https://github.com/sgnd/zoyya.git" },
  { kind: "out", text: "Cloning into 'zoyya'..." },
  { kind: "out", text: "..." },
  { kind: "cmd", text: "cd zoyya && make build" },
  { kind: "out", text: "go build -mod=readonly -o bin/zoyya ./cmd/zoyya" },
  { kind: "cmd", text: "./bin/zoyya; echo $?" },
  { kind: "out", text: "zoyya: not built yet", key: true },
  { kind: "out", text: "1" },
]

/** `output` is a line the program prints, shown under the sentence that talks about it. */
type Item = { title: string; body: string; output?: string }
type Faq = { q: string; a: string }
type Link = { label: string; href: string }

export type Copy = {
  htmlLang: string
  ogLocale: string
  /** `card` is the tagline printed on the social card. */
  meta: { title: string; description: string; card: string }
  header: {
    homeLabel: string
    skipLabel: string
    navLabel: string
    nav: { today: string; plan: string; faq: string }
    otherLanguage: { label: string; lang: Lang }
    themeToLight: string
    themeToDark: string
  }
  hero: {
    before: string
    accent: string
    after: string
    sub: string
    follow: string
    today: string
    sessionLabel: string
    sessionNote: string
  }
  today: { title: string; lede: string; exists: { title: string; items: readonly Item[] }; missing: { title: string; items: readonly Item[] } }
  plan: { title: string; lede: string; rows: readonly Item[] }
  faq: { title: string; items: readonly Faq[] }
  errors: { title: string; body: string; retry: string; reload: string }
  notFound: { title: string; body: string; home: string }
  footer: {
    tag: string
    product: { title: string; links: readonly Link[] }
    project: { title: string; links: readonly Link[] }
    legal: { title: string; links: readonly Link[] }
    rights: string
    madeIn: string
  }
}

const en: Copy = {
  htmlLang: "en",
  ogLocale: "en_US",
  meta: {
    title: "zoyya · A per-program firewall, in early development",
    description:
      "A per-program firewall for macOS, Linux and Windows, built in the open. Early stage: the public repository holds a project skeleton and nothing to install yet.",
    card: "A firewall for each program, built in the open",
  },
  header: {
    homeLabel: "zoyya home",
    skipLabel: "Skip to content",
    navLabel: "Page sections",
    nav: { today: "Today", plan: "Plan", faq: "Questions" },
    otherLanguage: { label: "Bahasa Indonesia", lang: "id" },
    themeToLight: "Switch to light theme",
    themeToDark: "Switch to dark theme",
  },
  hero: {
    before: "A firewall for ",
    accent: "each program",
    after: ", built in the open.",
    sub: "A command line that is meant to show which programs on your Mac, Linux or Windows machine connect to which hosts, and to let you allow or deny each connection. It is open source and early: there is nothing to install yet.",
    follow: "Follow it on GitHub",
    today: "See what exists today",
    sessionLabel: "Terminal session: build the public repository and run it",
    sessionNote: `Run from a clone of the public repository at commit ${CHECKED_COMMIT}.`,
  },
  today: {
    title: "What exists today",
    lede: `The public repository at commit ${CHECKED_COMMIT} is a project skeleton, not a firewall.`,
    exists: {
      title: "In the repository",
      items: [
        {
          title: "A Go project",
          body: "A Go module and one entry point, `cmd/zoyya`, with a test gate (format, vet, tests, build) that runs on every change.",
        },
        {
          title: "A build that says so",
          body: "It builds a `zoyya` program. Whatever you give it, the program prints this line and exits with code 1.",
          output: "zoyya: not built yet",
        },
        {
          title: "Licence and policy",
          body: "AGPL-3.0, a commercial licence on request, and a security policy with private reporting.",
        },
      ],
    },
    missing: {
      title: "Not built yet",
      items: [
        { title: "Protection", body: "Nothing is protected today. Do not rely on it to block anything." },
        { title: "Any working command", body: "Nothing shows a connection, and nothing allows or denies one." },
        { title: "A release", body: "There is no tag, no installer, no package and no download." },
      ],
    },
  },
  plan: {
    title: "What it is being built to do",
    lede: "This is the plan, not a feature list. Each line below describes something that does not work yet.",
    rows: [
      {
        title: "See every connection",
        body: "Which program connects to which host, on which port and protocol, on your own machine.",
      },
      {
        title: "Decide each one",
        body: "Allow, deny or ask, per program and per host, port or protocol. A connection that no rule covers is meant to wait for your answer.",
      },
      {
        title: "The same for people and agents",
        body: "One command line for a person and for an AI agent, with stable JSON output.",
      },
      {
        title: "Three systems, one tool",
        body: "macOS, Linux and Windows, as the same command line.",
      },
    ],
  },
  faq: {
    title: "Short answers",
    items: [
      {
        q: "Is it free?",
        a: "The command line is open source under AGPL-3.0, and a commercial licence is available on request. Paid code never enters the repository.",
      },
      {
        q: "What does this site store on my device?",
        a: "It has no form, no sign-in and no cookies. The only thing it stores is your light or dark choice, in your browser.",
      },
      {
        q: "How do I follow along, or report a problem?",
        a: "The open issues on GitHub are the plan. For a security problem, use the private reporting that the security policy describes, not a public issue.",
      },
    ],
  },
  errors: {
    title: "Something went wrong",
    body: "An unexpected error occurred. Try again, or reload the page.",
    retry: "Try again",
    reload: "Reload the page",
  },
  notFound: {
    title: "This page is not here",
    body: "The link may be old, or the page may have moved.",
    home: "Go to zoyya",
  },
  footer: {
    tag: "A per-program firewall, built in the open by Efolusi.",
    product: {
      title: "zoyya",
      links: [
        { label: "Today", href: "#today" },
        { label: "Plan", href: "#plan" },
        { label: "Questions", href: "#faq" },
      ],
    },
    project: {
      title: "Project",
      links: [
        { label: "Source on GitHub", href: REPO_URL },
        { label: "Open issues", href: ISSUES_URL },
        { label: "Licence (AGPL-3.0)", href: LICENSE_URL },
        { label: "Security policy", href: SECURITY_URL },
        { label: "More Efolusi products", href: EFOLUSI_URL },
        { label: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
      ],
    },
    legal: {
      title: "Legal",
      links: [
        { label: "Terms of service (Efolusi)", href: PLATFORM_TERMS_URL.en },
        { label: "Privacy policy (Efolusi)", href: PLATFORM_PRIVACY_URL.en },
      ],
    },
    rights: "All rights reserved.",
    madeIn: "Made in Indonesia",
  },
}

const id: Copy = {
  htmlLang: "id",
  ogLocale: "id_ID",
  meta: {
    title: "zoyya · Firewall per program, tahap awal",
    description:
      "Firewall per program untuk macOS, Linux, dan Windows, dibangun secara terbuka. Masih awal: repositorinya baru berupa kerangka proyek, belum ada yang bisa dipasang.",
    card: "Firewall untuk setiap program, dibangun secara terbuka",
  },
  header: {
    homeLabel: "Beranda zoyya",
    skipLabel: "Lewati ke konten",
    navLabel: "Bagian halaman",
    nav: { today: "Saat ini", plan: "Rencana", faq: "Tanya jawab" },
    otherLanguage: { label: "English", lang: "en" },
    themeToLight: "Ganti ke tema terang",
    themeToDark: "Ganti ke tema gelap",
  },
  hero: {
    before: "Firewall untuk ",
    accent: "setiap program",
    after: ", dibangun secara terbuka.",
    sub: "Baris perintah yang dirancang untuk menunjukkan program mana di Mac, Linux, atau Windows Anda yang tersambung ke host mana, lalu mengizinkan atau menolak setiap sambungan. Sumber terbuka dan masih awal: belum ada yang bisa dipasang.",
    follow: "Ikuti di GitHub",
    today: "Lihat yang ada saat ini",
    sessionLabel: "Sesi terminal: membangun repositori publik lalu menjalankannya",
    sessionNote: `Dijalankan dari hasil kloning repositori publik pada commit ${CHECKED_COMMIT}.`,
  },
  today: {
    title: "Yang ada saat ini",
    lede: `Repositori publik pada commit ${CHECKED_COMMIT} berupa kerangka proyek, bukan firewall.`,
    exists: {
      title: "Di repositori",
      items: [
        {
          title: "Proyek Go",
          body: "Modul Go dan satu titik masuk, `cmd/zoyya`, dengan gerbang pengujian (format, vet, tes, build) yang berjalan pada setiap perubahan.",
        },
        {
          title: "Build yang jujur",
          body: "Build menghasilkan program `zoyya`. Apa pun yang diberikan, programnya mencetak baris ini lalu keluar dengan kode 1.",
          output: "zoyya: not built yet",
        },
        {
          title: "Lisensi dan kebijakan",
          body: "AGPL-3.0, lisensi komersial atas permintaan, dan kebijakan keamanan dengan pelaporan privat.",
        },
      ],
    },
    missing: {
      title: "Belum dibangun",
      items: [
        { title: "Perlindungan", body: "Belum ada yang terlindungi. Jangan mengandalkannya untuk memblokir apa pun." },
        { title: "Perintah yang berfungsi", body: "Belum ada yang menampilkan sambungan, dan belum ada yang mengizinkan atau menolaknya." },
        { title: "Rilis", body: "Belum ada tag, pemasang, paket, ataupun unduhan." },
      ],
    },
  },
  plan: {
    title: "Yang sedang dibangun",
    lede: "Ini rencana, bukan daftar fitur. Setiap baris di bawah ini menjelaskan sesuatu yang belum berfungsi.",
    rows: [
      {
        title: "Lihat setiap sambungan",
        body: "Program mana tersambung ke host mana, lewat port dan protokol apa, di komputer Anda sendiri.",
      },
      {
        title: "Putuskan satu per satu",
        body: "Izinkan, tolak, atau tanya, per program dan per host, port, atau protokol. Sambungan yang tidak diatur oleh aturan mana pun dirancang untuk menunggu jawaban Anda.",
      },
      {
        title: "Sama untuk orang dan agen",
        body: "Satu baris perintah untuk orang dan untuk agen AI, dengan keluaran JSON yang stabil.",
      },
      {
        title: "Tiga sistem, satu alat",
        body: "macOS, Linux, dan Windows, sebagai baris perintah yang sama.",
      },
    ],
  },
  faq: {
    title: "Jawaban singkat",
    items: [
      {
        q: "Apakah gratis?",
        a: "Baris perintahnya bersumber terbuka di bawah AGPL-3.0, dan lisensi komersial tersedia atas permintaan. Kode berbayar tidak pernah masuk ke repositori.",
      },
      {
        q: "Apa yang disimpan situs ini di perangkat saya?",
        a: "Tidak ada formulir, tidak ada fitur masuk, dan tidak ada cookie. Satu-satunya yang disimpan adalah pilihan tema terang atau gelap, di peramban Anda.",
      },
      {
        q: "Bagaimana mengikuti perkembangannya, atau melaporkan masalah?",
        a: "Isu yang terbuka di GitHub adalah rencananya. Untuk masalah keamanan, gunakan pelaporan privat yang dijelaskan di kebijakan keamanan, bukan isu publik.",
      },
    ],
  },
  errors: {
    title: "Terjadi kesalahan",
    body: "Terjadi kesalahan yang tidak terduga. Coba lagi, atau muat ulang halaman.",
    retry: "Coba lagi",
    reload: "Muat ulang halaman",
  },
  notFound: {
    title: "Halaman ini tidak ada",
    body: "Tautannya mungkin sudah lama, atau halamannya sudah dipindahkan.",
    home: "Ke beranda zoyya",
  },
  footer: {
    tag: "Firewall per program, dibangun secara terbuka oleh Efolusi.",
    product: {
      title: "zoyya",
      links: [
        { label: "Saat ini", href: "#today" },
        { label: "Rencana", href: "#plan" },
        { label: "Tanya jawab", href: "#faq" },
      ],
    },
    project: {
      title: "Proyek",
      links: [
        { label: "Kode sumber di GitHub", href: REPO_URL },
        { label: "Isu terbuka", href: ISSUES_URL },
        { label: "Lisensi (AGPL-3.0)", href: LICENSE_URL },
        { label: "Kebijakan keamanan", href: SECURITY_URL },
        { label: "Produk Efolusi lainnya", href: EFOLUSI_URL },
        { label: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
      ],
    },
    legal: {
      title: "Legal",
      links: [
        { label: "Ketentuan layanan (Efolusi)", href: PLATFORM_TERMS_URL.id },
        { label: "Kebijakan privasi (Efolusi)", href: PLATFORM_PRIVACY_URL.id },
      ],
    },
    rights: "Seluruh hak dilindungi.",
    madeIn: "Dibuat di Indonesia",
  },
}

export const COPY: Record<Lang, Copy> = { en, id }
