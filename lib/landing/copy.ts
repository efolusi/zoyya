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
 * waitlist, no claim of protection. test/copy.test.ts fails on the words of such a claim.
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

type Item = { title: string; body: string }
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
    nav: { today: string; plan: string; limits: string; faq: string }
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
  limits: { title: string; lede: string; items: readonly Item[] }
  faq: { title: string; items: readonly Faq[] }
  errors: { title: string; body: string; retry: string; reload: string }
  notFound: { title: string; body: string; home: string }
  band: { before: string; accent: string; after: string; body: string; follow: string; today: string }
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
    nav: { today: "Today", plan: "Plan", limits: "Limits", faq: "Questions" },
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
    sessionNote: `Run from a clone of the public repository at commit ${CHECKED_COMMIT}. The program prints this line whatever you give it, because no command is built yet.`,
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
          body: "It builds a `zoyya` program. Run it and it prints `zoyya: not built yet` and exits with code 1.",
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
        { title: "Any working command", body: "Nothing shows a connection, and nothing allows or denies one." },
        { title: "A release", body: "There is no tag, no installer, no package and no download." },
        { title: "Apps and a hosted service", body: "Neither exists." },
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
  limits: {
    title: "What it will not do",
    lede: "A firewall is a security product, so this page names its limits before there is anything to rely on.",
    items: [
      {
        title: "Nothing is protected today",
        body: "Until a release says otherwise, treat zoyya as not running. Do not rely on it to block anything.",
      },
      {
        title: "An administrator can switch it off",
        body: "A program running with full administrator rights can change or stop any firewall on the same machine. Defending against that is not the plan.",
      },
      {
        title: "It is not antivirus",
        body: "It is about which program talks to which host. It will not scan files or remove malware.",
      },
      {
        title: "Coverage will differ by system",
        body: "What it can see and hold back will not be the same on macOS, Linux and Windows. That will be written down per system once there is something to describe.",
      },
    ],
  },
  faq: {
    title: "Short answers",
    items: [
      {
        q: "Can I use it now?",
        a: "No. The public repository is a project skeleton. There is no release, and nothing to install.",
      },
      {
        q: "Is it free?",
        a: "The command line is open source under AGPL-3.0, and a commercial licence is available on request. Paid apps and a hosted service are planned as separate products in separate repositories, and none of them exists yet. The command line will hold no paid feature.",
      },
      {
        q: "Which systems will it run on?",
        a: "macOS, Linux and Windows. Nothing runs on any of them yet.",
      },
      {
        q: "Does this site collect anything?",
        a: "It has no form, no sign-in and no cookies. The only thing it keeps is your light or dark choice, in your browser.",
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
  band: {
    before: "Read the ",
    accent: "source",
    after: ".",
    body: "The code is AGPL-3.0 and on GitHub, and the open issues are the plan. There is nothing to install yet.",
    follow: "Source on GitHub",
    today: "What exists today",
  },
  footer: {
    tag: "A per-program firewall, built in the open by Efolusi.",
    product: {
      title: "zoyya",
      links: [
        { label: "Today", href: "#today" },
        { label: "Plan", href: "#plan" },
        { label: "Limits", href: "#limits" },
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
      "Firewall per program untuk macOS, Linux, dan Windows, dibangun terbuka. Masih awal: repositori publik baru berisi kerangka proyek, belum ada yang bisa dipasang.",
    card: "Firewall untuk setiap program, dibangun secara terbuka",
  },
  header: {
    homeLabel: "Beranda zoyya",
    skipLabel: "Lewati ke konten",
    navLabel: "Bagian halaman",
    nav: { today: "Saat ini", plan: "Rencana", limits: "Batasan", faq: "Tanya jawab" },
    otherLanguage: { label: "English", lang: "en" },
    themeToLight: "Ganti ke tema terang",
    themeToDark: "Ganti ke tema gelap",
  },
  hero: {
    before: "Firewall untuk ",
    accent: "setiap program",
    after: ", dibangun secara terbuka.",
    sub: "Baris perintah yang dirancang untuk menunjukkan program mana di Mac, Linux, atau Windows milik sendiri yang tersambung ke host mana, dan memungkinkan setiap sambungan diizinkan atau ditolak. Sumber terbuka dan masih awal: belum ada yang bisa dipasang.",
    follow: "Ikuti di GitHub",
    today: "Lihat yang ada saat ini",
    sessionLabel: "Sesi terminal: bangun repositori publik lalu jalankan",
    sessionNote: `Dijalankan dari hasil kloning repositori publik pada commit ${CHECKED_COMMIT}. Programnya mencetak baris ini apa pun yang diberikan, karena belum ada perintah yang dibangun.`,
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
          title: "Build yang berterus terang",
          body: "Ia membangun program `zoyya`. Saat dijalankan, ia mencetak `zoyya: not built yet` lalu keluar dengan kode 1.",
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
        { title: "Perintah yang berfungsi", body: "Belum ada yang menampilkan sambungan, dan belum ada yang mengizinkan atau menolaknya." },
        { title: "Rilis", body: "Belum ada tag, pemasang, paket, ataupun unduhan." },
        { title: "Aplikasi dan layanan daring", body: "Keduanya belum ada." },
      ],
    },
  },
  plan: {
    title: "Yang sedang dibangun",
    lede: "Ini rencana, bukan daftar fitur. Setiap baris di bawah ini menjelaskan sesuatu yang belum berfungsi.",
    rows: [
      {
        title: "Lihat setiap sambungan",
        body: "Program mana tersambung ke host mana, lewat port dan protokol apa, di komputer sendiri.",
      },
      {
        title: "Putuskan satu per satu",
        body: "Izinkan, tolak, atau tanya, per program dan per host, port, atau protokol. Sambungan yang tidak tercakup aturan mana pun dirancang untuk menunggu jawaban.",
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
  limits: {
    title: "Yang tidak akan dilakukannya",
    lede: "Firewall adalah produk keamanan, jadi halaman ini menyebut batasnya sebelum ada sesuatu yang bisa diandalkan.",
    items: [
      {
        title: "Belum ada yang terlindungi",
        body: "Sebelum ada rilis yang menyatakan sebaliknya, anggap zoyya tidak berjalan. Jangan mengandalkannya untuk memblokir apa pun.",
      },
      {
        title: "Administrator bisa mematikannya",
        body: "Program yang berjalan dengan hak administrator penuh dapat mengubah atau menghentikan firewall apa pun di mesin yang sama. Melawan hal itu bukan rencananya.",
      },
      {
        title: "Bukan antivirus",
        body: "Fokusnya program mana berbicara dengan host mana. Ia tidak akan memindai berkas atau menghapus malware.",
      },
      {
        title: "Cakupan berbeda tiap sistem",
        body: "Yang dapat dilihat dan ditahannya tidak akan sama di macOS, Linux, dan Windows. Hal itu akan dituliskan per sistem setelah ada yang bisa dijelaskan.",
      },
    ],
  },
  faq: {
    title: "Jawaban singkat",
    items: [
      {
        q: "Bisakah saya memakainya sekarang?",
        a: "Belum. Repositori publiknya masih kerangka proyek. Belum ada rilis, dan belum ada yang bisa dipasang.",
      },
      {
        q: "Apakah gratis?",
        a: "Baris perintahnya bersumber terbuka di bawah AGPL-3.0, dan lisensi komersial tersedia atas permintaan. Aplikasi berbayar dan layanan daring direncanakan sebagai produk terpisah di repositori terpisah, dan belum ada satu pun. Baris perintahnya tidak akan memuat fitur berbayar.",
      },
      {
        q: "Di sistem apa ia akan berjalan?",
        a: "macOS, Linux, dan Windows. Belum ada yang berjalan di salah satunya.",
      },
      {
        q: "Apakah situs ini mengumpulkan data?",
        a: "Tidak ada formulir, akun masuk, ataupun cookie. Satu-satunya yang disimpan adalah pilihan tema terang atau gelap, di peramban.",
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
  band: {
    before: "Baca ",
    accent: "kode sumbernya",
    after: ".",
    body: "Kode sumbernya berlisensi AGPL-3.0 dan ada di GitHub, dan isu yang terbuka adalah rencananya. Belum ada yang bisa dipasang.",
    follow: "Kode sumber di GitHub",
    today: "Lihat yang ada saat ini",
  },
  footer: {
    tag: "Firewall per program, dibangun secara terbuka oleh Efolusi.",
    product: {
      title: "zoyya",
      links: [
        { label: "Saat ini", href: "#today" },
        { label: "Rencana", href: "#plan" },
        { label: "Batasan", href: "#limits" },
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
