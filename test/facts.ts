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
export type Text = { title: string; body: string; output?: string }
export type Fact = { en: Text; id: Text; source: readonly Source[] }

/** The labels a part that is not built yet carries, and nothing else carries. */
export const SOON: Record<Lang, string> = { en: "Coming soon", id: "Segera hadir" }

/** What works at CHECKED_COMMIT: the "Works today" column. */
export const WORKS_ROWS: readonly Fact[] = [
  {
    en: {
      title: "Connections on Linux",
      body: "The service, `zoyyad`, records each outgoing TCP and UDP connection: the account, the program and its parents, the address, the port, the protocol and the host name from DNS.",
    },
    id: {
      title: "Sambungan di Linux",
      body: "Layanannya, `zoyyad`, mencatat setiap sambungan keluar lewat TCP dan UDP: akun, program beserta proses induknya, alamat, port, protokol, dan nama host dari DNS.",
    },
    source: [
      { file: "README.md", text: "On Linux `zoyyad` also runs the sensor" },
      { file: "README.md", text: "see each outgoing connect over TCP and UDP" },
      { file: "README.md", text: "writes a log row with the account, the program, its parents, the address, the port and the protocol" },
      { file: "README.md", text: "Host names come from DNS answers only." },
    ],
  },
  {
    en: {
      title: "One command line",
      body: "It builds from source with Go, and its help starts with this line. Every command answers in text at a terminal and in one JSON envelope when piped.",
      output: "A per-program firewall and network monitor",
    },
    id: {
      title: "Satu baris perintah",
      body: "Baris perintahnya dibangun dari kode sumber dengan Go. Bantuannya diawali dengan baris ini. Setiap perintah menjawab dengan teks di terminal dan dengan satu amplop JSON saat keluarannya disalurkan ke program lain.",
      output: "A per-program firewall and network monitor",
    },
    source: [
      { file: "README.md", text: "Needs Go (see `go.mod`)." },
      { file: "README.md", text: "The output is plain text at a terminal and one JSON envelope when piped." },
      { file: "internal/cli/table.go", text: '"": "A per-program firewall and network monitor"' },
    ],
  },
  {
    en: {
      title: "Status and health checks",
      body: "The status and doctor commands show what the service is doing and what the sensor found, with a fix for each fault.",
    },
    id: {
      title: "Status dan pemeriksaan kesehatan",
      body: "Perintah status dan doctor menunjukkan apa yang sedang dikerjakan layanan dan apa yang ditemukan sensor, beserta perbaikan untuk setiap gangguan.",
    },
    source: [
      { file: "README.md", text: "Only `zoyya version`, `zoyya schema`, `zoyya status`, `zoyya doctor`" },
      { file: "README.md", text: "gives a fix for each fault and lists what the sensor found on Linux" },
    ],
  },
  {
    en: { title: "Licence and policy", body: "AGPL-3.0, a commercial licence on request, and a security policy with private reporting." },
    id: { title: "Lisensi dan kebijakan", body: "AGPL-3.0, lisensi komersial atas permintaan, dan kebijakan keamanan dengan pelaporan privat." },
    source: [
      { file: "README.md", text: "(AGPL-3.0)" },
      { file: "COMMERCIAL_LICENSE.md", text: "you can buy a **commercial license** instead." },
      { file: "SECURITY.md", text: "Use GitHub's private reporting" },
    ],
  },
]

/**
 * What is not built at CHECKED_COMMIT: the "Coming soon" column. The first row says what a person
 * must know about a firewall that does not decide yet: every connection goes through.
 */
export const COMING_ROWS: readonly Fact[] = [
  {
    en: {
      title: "Allow, deny and ask",
      body: "Rules per program, host, port and protocol, and a question for each connection that no rule covers. Until then, every connection goes through.",
    },
    id: {
      title: "Izinkan, tolak, dan tanya",
      body: "Aturan per program, host, port, dan protokol, serta pertanyaan untuk setiap sambungan yang tidak diatur oleh aturan mana pun. Sampai saat itu, setiap sambungan tetap diteruskan.",
    },
    source: [
      { file: "README.md", text: "no firewall command is built yet" },
      { file: "README.md", text: 'It blocks nothing yet: every program on the cgroup tree returns "allow"' },
    ],
  },
  {
    en: { title: "The connection list", body: "A command that lists and follows the connections the service records." },
    id: { title: "Daftar sambungan", body: "Perintah yang menampilkan dan mengikuti sambungan yang dicatat layanan." },
    source: [{ file: "README.md", text: "Every other command answers `NOT_BUILT` (exit 1) until its work lands." }],
  },
  {
    en: { title: "macOS and Windows", body: "The sensor on macOS and Windows, and the service on Windows." },
    id: { title: "macOS dan Windows", body: "Sensor di macOS dan Windows, serta layanannya di Windows." },
    source: [
      { file: "README.md", text: "on macOS, that the platform sensor is not installed yet" },
      { file: "README.md", text: "On other systems it stops with `PLATFORM_UNSUPPORTED`." },
    ],
  },
  {
    en: { title: "Installer", body: "A release, an installer and packages that set up the service for you. Today it builds from source." },
    id: {
      title: "Pemasang",
      body: "Rilis, pemasang, dan paket yang menyiapkan layanannya untuk Anda. Saat ini baris perintahnya dibangun dari kode sumber.",
    },
    // test/cli-source.test.ts also checks that the checkout holds no release file.
    source: [{ file: "README.md", text: "It is not installed as a service yet." }],
  },
]

/**
 * What zoyya does: the features block. Each row is a line of the repository's README, in other
 * words. `soon` marks a row that is not built yet: its title ends in " · Coming soon".
 */
export const PLAN_ROWS: readonly (Fact & { soon?: true })[] = [
  {
    en: { title: "See every connection · Coming soon", body: "On Linux the service records which program connects to which host, on which port and protocol. A command lists them for you." },
    id: { title: "Lihat setiap sambungan · Segera hadir", body: "Di Linux, layanannya mencatat program mana yang tersambung ke host mana, lewat port dan protokol apa. Sebuah perintah menampilkannya untuk Anda." },
    source: [
      { file: "README.md", text: "Every connection is visible" },
      { file: "README.md", text: "On Linux `zoyyad` also runs the sensor" },
      { file: "README.md", text: "the address, the port and the protocol" },
    ],
    // `zoyya connection list` answers NOT_BUILT at CHECKED_COMMIT: the records exist, the command that lists them does not.
    soon: true,
  },
  {
    en: {
      title: "Decide each one · Coming soon",
      body: "Allow, deny or ask, per program and per host, port or protocol. A connection that no rule covers waits for your answer.",
    },
    id: {
      title: "Putuskan satu per satu · Segera hadir",
      body: "Izinkan, tolak, atau tanya, per program dan per host, port, atau protokol. Sambungan yang tidak diatur oleh aturan mana pun menunggu jawaban Anda.",
    },
    source: [
      { file: "README.md", text: "allow, deny or ask for each one" },
      { file: "README.md", text: "unknown ones wait for your answer" },
    ],
    soon: true,
  },
  {
    en: { title: "The same for people and agents", body: "One command line for a person and for an AI agent, with stable JSON output." },
    id: { title: "Sama untuk orang dan agen", body: "Satu baris perintah untuk orang dan untuk agen AI, dengan keluaran JSON yang stabil." },
    source: [{ file: "README.md", text: "The same commands for a person and for an AI agent, with a stable JSON output" }],
  },
  {
    en: { title: "Three systems, one tool", body: "One command line for macOS, Linux and Windows. The sensor runs on Linux today." },
    id: { title: "Tiga sistem, satu alat", body: "Satu baris perintah untuk macOS, Linux, dan Windows. Sensornya berjalan di Linux saat ini." },
    source: [
      { file: "README.md", text: "Mac, Linux or Windows machine" },
      { file: "README.md", text: "on macOS, that the platform sensor is not installed yet" },
    ],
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
      { file: "COMMERCIAL_LICENSE.md", text: "you can buy a **commercial license** instead." },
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
      a: "Watch the repository on GitHub: its open issues list the work that comes next. For a security problem, use the private reporting that the security policy describes, not a public issue.",
    },
    id: {
      q: "Bagaimana mengikuti perkembangannya, atau melaporkan masalah?",
      a: "Pantau repositorinya di GitHub: isu yang terbuka berisi pekerjaan berikutnya. Untuk masalah keamanan, gunakan pelaporan privat yang dijelaskan di kebijakan keamanan, bukan isu publik.",
    },
    source: [
      { file: "README.md", text: "The planned work is in the [issues]" },
      { file: "SECURITY.md", text: "Do not open a public issue for a vulnerability." },
      { file: "SECURITY.md", text: "Use GitHub's private reporting" },
    ],
  },
]

/** The systems the repository names. The page names no other. */
export const SYSTEMS = ["macOS", "Linux", "Windows"] as const

export const OTHER_SYSTEMS = /\b(FreeBSD|OpenBSD|NetBSD|BSD|Solaris|illumos|Android|iOS|iPadOS|ChromeOS|Chrome OS|Ubuntu|Debian|Fedora|Arch|NixOS|Raspberry|HarmonyOS|watchOS|tvOS)\b/i
