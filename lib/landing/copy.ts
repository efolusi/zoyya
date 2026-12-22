/**
 * All text of the landing page, in English and Indonesian.
 *
 * COPY RULE: the page shows zoyya as the product it is, in the present tense. What the public
 * repository (the sgnd/zoyya repository, REPO_URL) runs at CHECKED_COMMIT is said as working; a
 * part that is not built yet keeps its place with a "Coming soon" / "Segera hadir" label beside it
 * (the "Coming soon" column of the ledger, a plan row title ending in " · Coming soon", or the
 * hero sentence that starts with "Coming soon:"). The page never calls the product early, a
 * skeleton or a plan, and never says that allowing, denying, asking or installing works. There is
 * no release and no tag, so the page names a commit, not a version. When the commit moves, the
 * page is read again against the new files, then CHECKED_COMMIT and the `ref:` of
 * .github/workflows/ci.yml move together (test/ci.test.ts keeps the two in step).
 * test/cli-source.test.ts reads the files at that commit in CI; locally it runs when
 * ZOYYA_CLI_DIR names a checkout.
 *
 * What the page does not say: no install line, no date for anything, no price, no sign-in, no
 * waitlist, no claim of protection, nothing about products the repository does not hold.
 * test/copy.test.ts fails on the words of such a claim, and test/facts.ts ties every sentence that
 * describes the repository (what works, what is coming, the features, the answers) to its README,
 * SECURITY.md, COMMERCIAL_LICENSE.md or AGENTS.md at CHECKED_COMMIT.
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
export const CHECKED_COMMIT = "158fc96"

/** The full commit, which the `ref:` of ci.yml names. */
export const CHECKED_COMMIT_FULL = "158fc965f54eda0bdf430daba3c721f9b1107efc"

/** A line of the terminal session: a command a person types, or what the machine printed. */
export type SessionLine = { kind: "cmd" | "out"; text: string; key?: true }

/**
 * A real run on a clone of the public repository at CHECKED_COMMIT, at a terminal: the clone, the
 * build, the first lines of the help. The words are the machine's own, so they are the same in
 * both languages; test/cli-source.test.ts finds each of them in the files of the checkout. The
 * clone's progress lines and the rest of the help are cut to a "..." each.
 */
export const SESSION: readonly SessionLine[] = [
  { kind: "cmd", text: "git clone https://github.com/sgnd/zoyya.git" },
  { kind: "out", text: "Cloning into 'zoyya'..." },
  { kind: "out", text: "..." },
  { kind: "cmd", text: "cd zoyya && make build" },
  { kind: "out", text: "go build -mod=readonly -o bin/zoyya ./cmd/zoyya" },
  { kind: "cmd", text: "./bin/zoyya --help" },
  { kind: "out", text: "usage: zoyya <command> [flags]" },
  { kind: "out", text: "A per-program firewall and network monitor", key: true },
  { kind: "out", text: "..." },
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
    title: "zoyya · A per-program firewall for macOS, Linux and Windows",
    description:
      "A per-program firewall for macOS, Linux and Windows. On Linux it records which program connects to which host. Open source, for people and AI agents.",
    card: "A firewall for each program, built in the open",
  },
  header: {
    homeLabel: "zoyya home",
    skipLabel: "Skip to content",
    navLabel: "Page sections",
    nav: { today: "Today", plan: "Features", faq: "Questions" },
    otherLanguage: { label: "Bahasa Indonesia", lang: "id" },
    themeToLight: "Switch to light theme",
    themeToDark: "Switch to dark theme",
  },
  hero: {
    before: "A firewall for ",
    accent: "each program",
    after: ", built in the open.",
    sub: "A command line for your own Mac, Linux or Windows machine, for a person and for an AI agent. On Linux it records which program connects to which host, on which port and protocol. Coming soon: rules that allow, deny or ask for each connection.",
    follow: "Get the source on GitHub",
    today: "See what works today",
    sessionLabel: "Terminal session: build the command line and open its help",
    sessionNote: `Run from a clone of the public repository at commit ${CHECKED_COMMIT}.`,
  },
  today: {
    title: "Today",
    lede: `Checked against the public repository at commit ${CHECKED_COMMIT}.`,
    exists: {
      title: "Works today",
      items: [
        {
          title: "Connections on Linux",
          body: "The service, `zoyyad`, records each outgoing TCP and UDP connection: the account, the program and its parents, the address, the port, the protocol and the host name from DNS.",
        },
        {
          title: "One command line",
          body: "It builds from source with Go, and its help starts with this line. Every command answers in text at a terminal and in one JSON envelope when piped.",
          output: "A per-program firewall and network monitor",
        },
        {
          title: "Status and health checks",
          body: "The status and doctor commands show what the service is doing and what the sensor found, with a fix for each fault.",
        },
        {
          title: "Licence and policy",
          body: "AGPL-3.0, a commercial licence on request, and a security policy with private reporting.",
        },
      ],
    },
    missing: {
      title: "Coming soon",
      items: [
        {
          title: "Allow, deny and ask",
          body: "Rules per program, host, port and protocol, and a question for each connection that no rule covers. Until then, every connection goes through.",
        },
        { title: "The connection list", body: "A command that lists and follows the connections the service records." },
        { title: "macOS and Windows", body: "The sensor on macOS and Windows, and the service on Windows." },
        { title: "Installer", body: "A release, an installer and packages that set up the service for you. Today it builds from source." },
      ],
    },
  },
  plan: {
    title: "What it does",
    lede: "Per program, on your own machine, for a person and for an AI agent.",
    rows: [
      {
        title: "See every connection · Coming soon",
        body: "On Linux the service records which program connects to which host, on which port and protocol. A command lists them for you.",
      },
      {
        title: "Decide each one · Coming soon",
        body: "Allow, deny or ask, per program and per host, port or protocol. A connection that no rule covers waits for your answer.",
      },
      {
        title: "The same for people and agents",
        body: "One command line for a person and for an AI agent, with stable JSON output.",
      },
      {
        title: "Three systems, one tool",
        body: "One command line for macOS, Linux and Windows. The sensor runs on Linux today.",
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
        a: "Watch the repository on GitHub: its open issues list the work that comes next. For a security problem, use the private reporting that the security policy describes, not a public issue.",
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
        { label: "Features", href: "#plan" },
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
    title: "zoyya · Firewall per program untuk macOS, Linux, dan Windows",
    description:
      "Firewall per program untuk macOS, Linux, dan Windows. Di Linux, zoyya mencatat program mana yang tersambung ke host mana. Sumber terbuka, untuk orang dan agen AI.",
    card: "Firewall untuk setiap program, dibangun secara terbuka",
  },
  header: {
    homeLabel: "Beranda zoyya",
    skipLabel: "Lewati ke konten",
    navLabel: "Bagian halaman",
    nav: { today: "Saat ini", plan: "Fitur", faq: "Tanya jawab" },
    otherLanguage: { label: "English", lang: "en" },
    themeToLight: "Ganti ke tema terang",
    themeToDark: "Ganti ke tema gelap",
  },
  hero: {
    before: "Firewall untuk ",
    accent: "setiap program",
    after: ", dibangun secara terbuka.",
    sub: "Baris perintah untuk Mac, Linux, atau Windows Anda sendiri, untuk orang dan untuk agen AI. Di Linux, zoyya mencatat program mana yang tersambung ke host mana, lewat port dan protokol apa. Segera hadir: aturan yang mengizinkan, menolak, atau menanyakan setiap sambungan.",
    follow: "Buka kode sumber di GitHub",
    today: "Lihat yang berfungsi saat ini",
    sessionLabel: "Sesi terminal: membangun baris perintah lalu membuka bantuannya",
    sessionNote: `Dijalankan dari hasil kloning repositori publik pada commit ${CHECKED_COMMIT}.`,
  },
  today: {
    title: "Saat ini",
    lede: `Diperiksa terhadap repositori publik pada commit ${CHECKED_COMMIT}.`,
    exists: {
      title: "Berfungsi saat ini",
      items: [
        {
          title: "Sambungan di Linux",
          body: "Layanannya, `zoyyad`, mencatat setiap sambungan keluar lewat TCP dan UDP: akun, program beserta proses induknya, alamat, port, protokol, dan nama host dari DNS.",
        },
        {
          title: "Satu baris perintah",
          body: "Baris perintahnya dibangun dari kode sumber dengan Go. Bantuannya diawali dengan baris ini. Setiap perintah menjawab dengan teks di terminal dan dengan satu amplop JSON saat keluarannya disalurkan ke program lain.",
          output: "A per-program firewall and network monitor",
        },
        {
          title: "Status dan pemeriksaan kesehatan",
          body: "Perintah status dan doctor menunjukkan apa yang sedang dikerjakan layanan dan apa yang ditemukan sensor, beserta perbaikan untuk setiap gangguan.",
        },
        {
          title: "Lisensi dan kebijakan",
          body: "AGPL-3.0, lisensi komersial atas permintaan, dan kebijakan keamanan dengan pelaporan privat.",
        },
      ],
    },
    missing: {
      title: "Segera hadir",
      items: [
        {
          title: "Izinkan, tolak, dan tanya",
          body: "Aturan per program, host, port, dan protokol, serta pertanyaan untuk setiap sambungan yang tidak diatur oleh aturan mana pun. Sampai saat itu, setiap sambungan tetap diteruskan.",
        },
        { title: "Daftar sambungan", body: "Perintah yang menampilkan dan mengikuti sambungan yang dicatat layanan." },
        { title: "macOS dan Windows", body: "Sensor di macOS dan Windows, serta layanannya di Windows." },
        { title: "Pemasang", body: "Rilis, pemasang, dan paket yang menyiapkan layanannya untuk Anda. Saat ini baris perintahnya dibangun dari kode sumber." },
      ],
    },
  },
  plan: {
    title: "Yang dikerjakan zoyya",
    lede: "Per program, di komputer Anda sendiri, untuk orang dan untuk agen AI.",
    rows: [
      {
        title: "Lihat setiap sambungan · Segera hadir",
        body: "Di Linux, layanannya mencatat program mana yang tersambung ke host mana, lewat port dan protokol apa. Sebuah perintah menampilkannya untuk Anda.",
      },
      {
        title: "Putuskan satu per satu · Segera hadir",
        body: "Izinkan, tolak, atau tanya, per program dan per host, port, atau protokol. Sambungan yang tidak diatur oleh aturan mana pun menunggu jawaban Anda.",
      },
      {
        title: "Sama untuk orang dan agen",
        body: "Satu baris perintah untuk orang dan untuk agen AI, dengan keluaran JSON yang stabil.",
      },
      {
        title: "Tiga sistem, satu alat",
        body: "Satu baris perintah untuk macOS, Linux, dan Windows. Sensornya berjalan di Linux saat ini.",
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
        a: "Pantau repositorinya di GitHub: isu yang terbuka berisi pekerjaan berikutnya. Untuk masalah keamanan, gunakan pelaporan privat yang dijelaskan di kebijakan keamanan, bukan isu publik.",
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
        { label: "Fitur", href: "#plan" },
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
