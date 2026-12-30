import { linesOf } from "../install"
import type { Lang } from "../site/i18n"

/**
 * The guides of the docs: short, for a person who has not used Zoyya before. Each block is written in both
 * languages side by side, so the two pages always have the same steps in the same order. A command block is
 * the same in both languages and gets a copy button. Facts come from the README of the command line at the
 * release the site offers; every command they name is checked against the catalogue (test/docs.test.ts).
 */
type Words = Record<Lang, string>
export type Block =
  | { kind: "h"; id: string; text: Words }
  | { kind: "p"; text: Words }
  | { kind: "list"; items: Words[] }
  | { kind: "cmd"; lines: string[] }
  /**
   * What the command line prints, quoted word for word from its README, its tests or the code that prints it, at the
   * release the site offers. A fill is a value the program puts into a line at run time, with the file that holds it.
   */
  | { kind: "out"; lines: string[]; source: string; fills?: Fill[] }
  /** Where to ask: an issue on GitHub and the mail address of lib/addresses.ts, as links. */
  | { kind: "help" }
  /** The note on the optional attestation check, with the link to its tool (lib/install.ts). */
  | { kind: "attest" }

export type Fill = { text: string; source: string }
export type Guide = { slug: string; title: Words; description: Words; blocks: Block[] }

const h = (id: string, en: string, idText: string): Block => ({ kind: "h", id, text: { en, id: idText } })
const p = (en: string, id: string): Block => ({ kind: "p", text: { en, id } })
const list = (...items: [string, string][]): Block => ({ kind: "list", items: items.map(([en, id]) => ({ en, id })) })
const cmd = (...lines: string[]): Block => ({ kind: "cmd", lines })
const out = (source: string, ...lines: string[]): Block => ({ kind: "out", lines, source })
const outFilled = (source: string, fills: Fill[], ...lines: string[]): Block => ({ kind: "out", lines, source, fills })

/**
 * Where the yes of a person comes from, said where a guide first asks for it. From the README of the release
 * ("The person check") and the prompt cmd/zoyya/daemon.go prints; test/docs.test.ts finds that line in the source.
 */
const PERSON_CHECK = p(
  'With polkit 125 or newer, polkit asks for an admin\'s password: on a desktop in a window of its own, at a plain terminal on that terminal. Without polkit, or with an older one, zoyya prints the change and a code of six characters, with the line "Type this code on this terminal and press Enter". Ubuntu 24.04, with polkit 124, gives the code. Type it on the terminal where you ran the command.',
  'Dengan polkit 125 atau yang lebih baru, polkit meminta kata sandi admin: di desktop lewat jendelanya sendiri, di terminal biasa lewat terminal itu. Tanpa polkit, atau dengan versi yang lebih lama, zoyya mencetak perubahannya dan kode enam karakter, dengan baris "Type this code on this terminal and press Enter". Ubuntu 24.04, dengan polkit 124, memberi kode ini. Ketik kode itu di terminal tempat Anda menjalankan perintahnya.',
)

export const GUIDES: Guide[] = [
  {
    slug: "install",
    title: { en: "Install Zoyya on Linux", id: "Memasang Zoyya di Linux" },
    description: {
      en: "Install the Zoyya command line on Linux from a deb or rpm package or an archive, check the download, and start the service.",
      id: "Pasang command line Zoyya di Linux dari paket deb, paket rpm, atau arsip, periksa unduhannya, lalu jalankan layanannya.",
    },
    blocks: [
      p("Zoyya runs on Linux today. macOS and Windows are Coming soon.", "Zoyya berjalan di Linux hari ini. macOS dan Windows Segera hadir."),
      p(
        "Each step below downloads the file, checks it, installs it and starts the service. zoyyad is that service: it records and blocks connections.",
        "Setiap langkah di bawah mengunduh file, memeriksanya, memasangnya, lalu menjalankan layanannya. zoyyad adalah layanan itu: ia mencatat dan memblokir sambungan.",
      ),
      h("needs", "What the computer needs", "Yang dibutuhkan komputer"),
      list(
        [
          "Linux 5.9 or later, with kernel BTF and cgroup v2. Kernel BTF is the kernel's description of its own types, in /sys/kernel/btf/vmlinux. cgroup v2 is the tree of process groups at /sys/fs/cgroup, where the sensor's programs attach. Without them the sensor sees no connection.",
          "Linux 5.9 atau yang lebih baru, dengan BTF kernel dan cgroup v2. BTF kernel adalah deskripsi kernel tentang tipe-tipenya sendiri, di /sys/kernel/btf/vmlinux. cgroup v2 adalah pohon kelompok proses di /sys/fs/cgroup, tempat program sensor dipasang. Tanpa keduanya, sensor tidak melihat sambungan apa pun.",
        ],
        ["systemd, which runs zoyyad.", "systemd, yang menjalankan zoyyad."],
        [
          "polkit 125 or newer, for an admin's password before a change that loosens; after an install from the archive, polkit 126 or newer, the first to read the action the archive puts in /usr/local/share/polkit-1/actions. Without it, or with an older one, Zoyya asks for a typed code instead.",
          "polkit 125 atau yang lebih baru, untuk kata sandi admin sebelum perubahan yang melonggarkan; setelah pemasangan dari arsip, polkit 126 atau yang lebih baru, versi pertama yang membaca aksi yang ditaruh arsip di /usr/local/share/polkit-1/actions. Tanpa polkit, atau dengan versi yang lebih lama, Zoyya meminta kode yang diketik.",
        ],
      ),
      p("Check them before you install:", "Periksa semuanya sebelum memasang:"),
      cmd("uname -r", "ls /sys/kernel/btf/vmlinux", "stat -fc %T /sys/fs/cgroup", "systemctl --version", "pkaction --version"),
      p(
        "uname -r prints the kernel version. ls finds the file when the kernel has BTF. stat prints cgroup2fs on cgroup v2. The last two print the versions of systemd and polkit. After the install, zoyya doctor names what the sensor lacks, down to each part of the kernel it needs.",
        "uname -r mencetak versi kernel. ls menemukan file itu jika kernel punya BTF. stat mencetak cgroup2fs pada cgroup v2. Dua baris terakhir mencetak versi systemd dan polkit. Setelah pemasangan, zoyya doctor menyebut yang kurang bagi sensor, sampai tiap bagian kernel yang dibutuhkannya.",
      ),
      { kind: "attest" },
      h("deb", "Debian and Ubuntu (deb)", "Debian dan Ubuntu (deb)"),
      p("For an amd64 computer:", "Untuk komputer amd64:"),
      cmd(...linesOf("deb", "amd64")),
      p("For arm64, the file name ends in _arm64.deb:", "Untuk arm64, nama filenya berakhir dengan _arm64.deb:"),
      cmd(...linesOf("deb", "arm64")),
      h("rpm", "Fedora and RHEL (rpm)", "Fedora dan RHEL (rpm)"),
      cmd(...linesOf("rpm", "amd64")),
      p("For arm64:", "Untuk arm64:"),
      cmd(...linesOf("rpm", "arm64")),
      h("archive", "Any Linux (archive)", "Linux apa pun (arsip)"),
      p(
        "Unpack the archive and run the install in its folder. It copies zoyya to /usr/local/bin.",
        "Buka arsipnya, lalu jalankan pemasangan di foldernya. Perintah ini menyalin zoyya ke /usr/local/bin.",
      ),
      cmd(...linesOf("archive", "amd64")),
      p("For arm64:", "Untuk arm64:"),
      cmd(...linesOf("archive", "arm64")),
      p(
        "On Fedora, sudo does not search /usr/local/bin. Run the installed command as sudo /usr/local/bin/zoyya.",
        "Di Fedora, sudo tidak mencari di /usr/local/bin. Jalankan perintah yang terpasang sebagai sudo /usr/local/bin/zoyya.",
      ),
      h("check", "What the checks do", "Fungsi pemeriksaannya"),
      list(
        ["sha256sum compares the file with the list of sums in SHA256SUMS.", "sha256sum membandingkan file dengan daftar sum di SHA256SUMS."],
        [
          "gh attestation verify shows that the release workflow of the repository built the file. It needs the GitHub CLI.",
          "gh attestation verify menunjukkan bahwa workflow rilis repositori itu yang membangun file. Perintah ini butuh GitHub CLI.",
        ],
      ),
      h("next", "Next step", "Langkah berikutnya"),
      p("Check that it runs:", "Periksa bahwa layanannya berjalan:"),
      cmd("zoyya status"),
      p("Then read the first use guide.", "Lalu baca panduan pemakaian pertama."),
      h("uninstall", "Remove Zoyya", "Menghapus Zoyya"),
      p("An install puts these files on the computer:", "Pemasangan menaruh file berikut di komputer:"),
      list(
        [
          "From a package: /usr/bin/zoyya, /usr/libexec/zoyya/zoyyad, the unit /usr/lib/systemd/system/zoyyad.service, the polkit action in /usr/share/polkit-1/actions, the country database in /usr/share/zoyya and the licences in /usr/share/doc/zoyya.",
          "Dari paket: /usr/bin/zoyya, /usr/libexec/zoyya/zoyyad, unit /usr/lib/systemd/system/zoyyad.service, aksi polkit di /usr/share/polkit-1/actions, database negara di /usr/share/zoyya, dan lisensi di /usr/share/doc/zoyya.",
        ],
        [
          "From the archive: /usr/local/bin/zoyya, /usr/local/libexec/zoyya/zoyyad, the unit /etc/systemd/system/zoyyad.service and the polkit action in /usr/local/share/polkit-1/actions.",
          "Dari arsip: /usr/local/bin/zoyya, /usr/local/libexec/zoyya/zoyyad, unit /etc/systemd/system/zoyyad.service, dan aksi polkit di /usr/local/share/polkit-1/actions.",
        ],
        [
          "Once zoyyad runs: the rules and settings in /etc/zoyya, the log and the connection history in /var/lib/zoyya, its socket in /run/zoyya, and its programs in /sys/fs/bpf/zoyya.",
          "Setelah zoyyad berjalan: aturan dan pengaturan di /etc/zoyya, log dan riwayat sambungan di /var/lib/zoyya, socket-nya di /run/zoyya, dan programnya di /sys/fs/bpf/zoyya.",
        ],
      ),
      p(
        "First remove the service and its data. zoyyad must run for this, and it asks for your password or a code:",
        "Pertama, hapus layanan dan datanya. zoyyad wajib berjalan untuk ini, dan ia meminta kata sandi atau kode Anda:",
      ),
      cmd("sudo zoyya service uninstall"),
      p(
        "It stops zoyyad, takes it off the boot, detaches its programs and opens the network. It deletes /etc/zoyya, /var/lib/zoyya and /run/zoyya. Add --keep-data to keep the rules, history and settings. After an install from the archive it also deletes the files the archive put there, and, without --keep-data, nothing is left.",
        "Perintah ini menghentikan zoyyad, mengeluarkannya dari boot, melepas programnya, dan membuka jaringan. Perintah ini menghapus /etc/zoyya, /var/lib/zoyya, dan /run/zoyya. Tambahkan --keep-data untuk menyimpan aturan, riwayat, dan pengaturan. Setelah pemasangan dari arsip, perintah ini juga menghapus file yang ditaruh arsip itu, dan, tanpa --keep-data, tidak ada yang tersisa.",
      ),
      p("The files of a package stay until you remove the package. On Debian and Ubuntu:", "File paket tetap ada sampai paketnya Anda hapus. Di Debian dan Ubuntu:"),
      cmd("sudo apt remove zoyya"),
      p("On Fedora and RHEL:", "Di Fedora dan RHEL:"),
      cmd("sudo dnf remove zoyya"),
      p(
        "Removing the package also stops zoyyad and opens the network. Without zoyya service uninstall first, /etc/zoyya and /var/lib/zoyya stay. On Debian and Ubuntu, sudo apt purge zoyya removes them too; on Fedora and RHEL, delete them by hand.",
        "Menghapus paket juga menghentikan zoyyad dan membuka jaringan. Tanpa zoyya service uninstall lebih dulu, /etc/zoyya dan /var/lib/zoyya tetap ada. Di Debian dan Ubuntu, sudo apt purge zoyya ikut menghapusnya; di Fedora dan RHEL, hapus keduanya secara manual.",
      ),
    ],
  },
  {
    slug: "first-use",
    title: { en: "Your first ten minutes with Zoyya", id: "Sepuluh menit pertama dengan Zoyya" },
    description: {
      en: "Start Zoyya, see which program talks to which host, block one program with a rule, and undo it. Each step has the one command to run.",
      id: "Jalankan Zoyya, lihat program mana yang berbicara dengan host mana, blokir satu program dengan aturan, lalu batalkan. Tiap langkah punya satu perintah.",
    },
    blocks: [
      p(
        "You need a Linux computer and a terminal. This guide uses Debian or Ubuntu. The install guide has the other packages.",
        "Anda butuh komputer Linux dan terminal. Panduan ini memakai Debian atau Ubuntu. Panduan pemasangan memuat paket lainnya.",
      ),
      h("start", "1. Install Zoyya and start it", "1. Pasang Zoyya dan jalankan"),
      p(
        "These lines download the package, check it, install it and start zoyyad. zoyyad is the part that watches the network.",
        "Baris-baris ini mengunduh paket, memeriksanya, memasangnya, lalu menjalankan zoyyad. zoyyad adalah bagian yang mengawasi jaringan.",
      ),
      p("For an amd64 computer:", "Untuk komputer amd64:"),
      cmd(...linesOf("deb", "amd64")),
      p("For an arm64 computer:", "Untuk komputer arm64:"),
      cmd(...linesOf("deb", "arm64")),
      { kind: "attest" },
      p("When the last line has worked, it prints:", "Jika baris terakhir berhasil, keluarannya:"),
      outFilled(
        "internal/cli/service.go",
        [{ text: "from the package", source: "internal/service/manager.go" }],
        "zoyyad is installed from the package, enabled at boot and running",
        "next: run `zoyya status` to see the mode, and `zoyya doctor` to check the install",
      ),
      p("zoyyad also starts at every boot from now on.", "Mulai sekarang zoyyad juga berjalan di setiap boot."),
      h("state", "2. Check the state", "2. Periksa keadaannya"),
      cmd("zoyya status"),
      p(
        "You see whether zoyyad runs, the mode, and the rules in force. A new install runs the mode silent-allow: it records every connection and blocks only what a rule denies.",
        "Anda melihat apakah zoyyad berjalan, modenya, dan aturan yang berlaku. Instalasi baru memakai mode silent-allow: semua sambungan dicatat, dan yang diblokir hanya yang ditolak aturan.",
      ),
      p("On a new install, the lines of the service and the mode read:", "Pada instalasi baru, baris layanan dan mode berbunyi:"),
      out(
        "internal/cli/remote_test.go",
        "service  running",
        "mode     silent-allow (if zoyyad stops, connections that no cached rule denies pass)",
      ),
      p("Then check the install:", "Lalu periksa instalasinya:"),
      cmd("zoyya doctor"),
      p(
        "Each line starts with ok, FAIL or not installed, then the check and what it found. A fault has its fix on the line below. The last line says whether anything failed. An example from the tests of the command line, with one fault:",
        "Setiap baris diawali ok, FAIL, atau not installed, lalu nama pemeriksaan dan temuannya. Gangguan punya perbaikan di baris bawahnya. Baris terakhir menyebut apakah ada yang gagal. Contoh dari pengujian command line, dengan satu gangguan:",
      ),
      out(
        "internal/cli/remote_test.go",
        "ok             socket folder  the socket and its folder belong to root and others cannot change them",
        "ok             daemon         zoyyad answers",
        "ok             state folder   /var/lib/zoyya is mode 0700",
        "FAIL           audit chain    the audit chain does not check at row 4",
        "                              fix: run `zoyya audit check`",
        "not installed  sensor         the platform sensor is not installed yet",
        "1 check(s) failed.",
      ),
      p("When nothing is wrong, the last line is:", "Jika tidak ada yang salah, baris terakhirnya:"),
      out("internal/cli/remote_test.go", "Nothing that was checked is wrong."),
      h("see", "3. See the connections", "3. Lihat sambungannya"),
      p("A connection is one program reaching one host. List them, one row per program:", "Sambungan adalah satu program yang menjangkau satu host. Daftarkan, satu baris per program:"),
      cmd("zoyya connection list --group program"),
      p("Without --group you see one row per connection, like this:", "Tanpa --group Anda melihat satu baris per sambungan, seperti ini:"),
      out(
        "internal/cli/connection_test.go",
        "ID      TIME                 DIR  PROTO  SERVER                             PROGRAM",
        "41      2026-12-01 09:00:00  out  tcp    www.example.com:443                /usr/bin/curl",
        "Only your account's connections are shown; with sudo, every account's.",
      ),
      p("Watch new ones live. Press Ctrl-C to stop:", "Lihat sambungan baru secara langsung. Tekan Ctrl-C untuk berhenti:"),
      cmd("zoyya connection list --follow"),
      h("block", "4. Block one program", "4. Blokir satu program"),
      p("A rule says what to do with a program or a host. This one stops curl from reaching example.com:", "Aturan menyebut apa yang dilakukan pada program atau host. Aturan ini mencegah curl menjangkau example.com:"),
      cmd("sudo zoyya rule create --program /usr/bin/curl --host example.com --action deny"),
      p(
        "Give the program by its real path, with links followed. Find it with readlink:",
        "Sebut program dengan path aslinya, dengan tautan diikuti. Temukan path itu dengan readlink:",
      ),
      cmd('readlink -f "$(command -v curl)"'),
      p("Zoyya prints the rule and the command that removes it again. The last line looks like this:", "Zoyya mencetak aturannya dan perintah yang menghapusnya lagi. Baris terakhirnya seperti ini:"),
      out("internal/cli/transfer_test.go", "to undo it: sudo zoyya rule remove r-00000003"),
      p("Now see the rule at work. Ask for the page, and give up after 5 seconds:", "Sekarang lihat aturannya bekerja. Minta halamannya, dan menyerah setelah 5 detik:"),
      cmd("curl --max-time 5 https://example.com"),
      p(
        "No page comes: Zoyya drops the connection, and curl ends with a timeout. The log has the row, and names the rule that denied it:",
        "Halamannya tidak datang: Zoyya membuang sambungannya, dan curl berhenti karena waktunya habis. Log memuat barisnya, dan menyebut aturan yang menolaknya:",
      ),
      cmd("zoyya connection list --focus example.com"),
      p("The end of that row looks like this, with the number of your rule:", "Akhir baris itu seperti ini, dengan nomor aturan Anda:"),
      out("internal/cli/connection_test.go", "/usr/bin/curl  [denied by rule 3]"),
      h("undo", "5. Undo it", "5. Batalkan"),
      p(
        "Run the command after to undo it. r-00000003 is the ID of the rule; use the ID of yours. The number of the rule works too:",
        "Jalankan perintah setelah to undo it. r-00000003 adalah ID aturan itu; pakai ID aturan Anda. Nomor aturannya juga bisa dipakai:",
      ),
      cmd("sudo zoyya rule remove r-00000003"),
      p("zoyya rule list shows every rule with its number.", "zoyya rule list menampilkan setiap aturan beserta nomornya."),
      p(
        "zoyya rule create, zoyya rule edit and zoyya import refuse a program in --program or --via (or in the imported file) that is not its full path (other than kernel or *), such as curl, and print the command that finds the full path. A rule made with a name alone in an older release matches no program: find such rules with zoyya rule list, and make them again with the full path.",
        "zoyya rule create, zoyya rule edit, dan zoyya import menolak program di --program atau --via (atau di berkas yang diimpor) yang bukan path lengkapnya (selain kernel atau *), misalnya curl, lalu menampilkan perintah untuk menemukan path lengkapnya. Aturan yang dibuat dengan nama saja di rilis lama tidak cocok dengan program apa pun: temukan aturan seperti itu dengan zoyya rule list, lalu buat lagi dengan path lengkapnya.",
      ),
      p(
        "Removing a deny rule loosens the firewall, so Zoyya asks for your password or a code first.",
        "Menghapus aturan deny melonggarkan firewall, jadi Zoyya meminta kata sandi atau kode Anda dulu.",
      ),
      PERSON_CHECK,
      p("With the rule gone, the same request gets its page:", "Setelah aturannya hilang, permintaan yang sama mendapat halamannya:"),
      cmd("curl --max-time 5 https://example.com"),
      h("fails", "When something fails", "Saat ada yang gagal"),
      p("Run the check. It names each fault and how to fix it:", "Jalankan pemeriksaan. Perintah ini menyebut setiap gangguan dan cara memperbaikinya:"),
      cmd("zoyya doctor"),
      p("The troubleshooting guide lists the common answers.", "Panduan pemecahan masalah mendaftar jawaban yang umum."),
    ],
  },
  {
    slug: "rules-and-modes",
    title: { en: "Rules and the strict modes", id: "Aturan dan mode ketat" },
    description: {
      en: "How a Zoyya rule allows or denies a program, what the four modes do, and how block-all rolls back after 60 seconds unless you confirm it.",
      id: "Cara aturan Zoyya mengizinkan atau menolak program, fungsi keempat modenya, dan cara block-all kembali setelah 60 detik bila tidak Anda konfirmasi.",
    },
    blocks: [
      h("rules", "Rules", "Aturan"),
      p(
        "A rule names a program, a host, a port or a protocol, and one action. A program, and --via, is given by its real path, with links followed, such as /usr/bin/curl; readlink -f \"$(command -v curl)\" prints it. The rules live in /etc/zoyya/rules.toml.",
        "Aturan menyebut program, host, port, atau protokol, dan satu tindakan. Program, juga --via, disebut dengan path aslinya, dengan tautan diikuti, misalnya /usr/bin/curl; readlink -f \"$(command -v curl)\" mencetaknya. Aturan disimpan di /etc/zoyya/rules.toml.",
      ),
      list(
        ["allow lets the connection pass.", "allow meloloskan sambungan."],
        ["deny blocks it.", "deny memblokirnya."],
        ["ask holds it back like deny. Asking you is Coming soon.", "ask menahannya seperti deny. Bertanya kepada Anda Segera hadir."],
        [
          "hide never lets a connection pass or stops it. It marks the connections it matches, to be left out of what Zoyya shows. Leaving them out: Coming soon.",
          "hide tidak pernah meloloskan atau menghentikan sambungan. Aturan ini menandai sambungan yang cocok agar tidak ditampilkan Zoyya. Menyembunyikannya: Segera hadir.",
        ],
        [
          "notify never lets a connection pass or stops it. It marks the connections it matches, to be told about. Telling you: Coming soon.",
          "notify tidak pernah meloloskan atau menghentikan sambungan. Aturan ini menandai sambungan yang cocok agar diberitahukan kepada Anda. Memberi tahu Anda: Segera hadir.",
        ],
      ),
      p("Make a temporary rule with --expires. This one ends after 5 minutes:", "Buat aturan sementara dengan --expires. Aturan ini berakhir setelah 5 menit:"),
      cmd("sudo zoyya rule create --program /usr/bin/curl --host tracker.example --action deny --expires 5m"),
      p("Check the rules for what can be tidied:", "Periksa aturan untuk melihat yang bisa dirapikan:"),
      cmd("zoyya rule check"),
      h("modes", "Modes", "Mode"),
      p("The mode decides what happens to a connection that no rule decides.", "Mode menentukan nasib sambungan yang tidak diputuskan aturan mana pun."),
      list(
        ["silent-allow (the default): it passes and is logged.", "silent-allow (bawaan): sambungan lolos dan dicatat."],
        ["silent-deny: it is blocked and logged. A rule that allows still lets it pass.", "silent-deny: sambungan diblokir dan dicatat. Aturan yang mengizinkan tetap meloloskannya."],
        ["block-all: everything is blocked, also what a rule allows. Only DNS and localhost pass.", "block-all: semuanya diblokir, juga yang diizinkan aturan. Hanya DNS dan localhost yang lolos."],
        ["ask: Coming soon.", "ask: Segera hadir."],
      ),
      p("silent-deny and block-all are the strict modes. Change the mode:", "silent-deny dan block-all adalah mode ketat. Ubah modenya:"),
      cmd("sudo zoyya config set mode silent-deny"),
      p(
        "Every mode change needs a person: you answer a password or a code. An AI agent cannot change the mode.",
        "Setiap perubahan mode butuh manusia: Anda menjawab kata sandi atau kode. Agen AI tidak bisa mengubah mode.",
      ),
      PERSON_CHECK,
      h("rollback", "The 60 second rollback of block-all", "Pemulihan 60 detik pada block-all"),
      p(
        "block-all can cut you off from the network. So it does not stay by itself. Turn it on:",
        "block-all bisa memutus Anda dari jaringan. Karena itu, mode ini tidak bertahan dengan sendirinya. Nyalakan:",
      ),
      cmd("sudo zoyya config set mode block-all"),
      p(
        "Run the same command again within 60 seconds to keep it. If you do not, the mode before comes back and zoyya status shows ROLLBACK_TIMEOUT.",
        "Jalankan perintah yang sama lagi dalam 60 detik agar mode ini tetap berlaku. Jika tidak, mode sebelumnya kembali dan zoyya status menampilkan ROLLBACK_TIMEOUT.",
      ),
      p("To leave block-all at once, set another mode. This works with the network cut:", "Untuk keluar dari block-all segera, pasang mode lain. Cara ini tetap jalan walau jaringan terputus:"),
      cmd("sudo zoyya config set mode silent-allow"),
      h("remote", "Over SSH: what the strict modes touch", "Lewat SSH: apa yang disentuh mode ketat"),
      p(
        "Zoyya judges only new connections that the computer starts. It does not touch connections that come in. So in every mode, block-all too, an open SSH session stays open and a new SSH login still reaches the computer.",
        "Zoyya hanya menilai sambungan baru yang dimulai komputer itu. Sambungan yang masuk tidak disentuh. Jadi di setiap mode, termasuk block-all, sesi SSH yang terbuka tetap terbuka dan login SSH baru tetap sampai ke komputer.",
      ),
      p(
        "A strict mode stops what the computer starts itself: an ssh, git or curl run on it, and any part of a login that goes out to the network, such as a directory server (LDAP), keys read from a cloud metadata service, or a tunnel the computer dials out to (WireGuard, Tailscale, cloudflared, autossh -R). A connection that is already open keeps going; its next new connection is stopped.",
        "Mode ketat menghentikan sambungan yang dimulai komputer itu sendiri: ssh, git, atau curl yang dijalankan di sana, dan setiap bagian login yang keluar ke jaringan, misalnya server direktori (LDAP), kunci yang dibaca dari layanan metadata cloud, atau terowongan yang dihubungi komputer itu ke luar (WireGuard, Tailscale, cloudflared, autossh -R). Sambungan yang sudah terbuka tetap berjalan; sambungan baru berikutnya dihentikan.",
      ),
      p(
        "If you reach the computer only through such a tunnel or login step, a strict mode can lock you out. In silent-deny, allow it with a rule first. block-all lets no rule through, so keep a console at hand before you confirm it.",
        "Jika Anda menjangkau komputer itu hanya lewat terowongan atau langkah login seperti itu, mode ketat bisa mengunci Anda di luar. Di silent-deny, izinkan dulu dengan aturan. block-all tidak meloloskan aturan apa pun, jadi siapkan konsol sebelum Anda mengonfirmasinya.",
      ),
      p(
        "To get back in, log in over SSH with a terminal and set another mode. Zoyya asks for your password or a code on that terminal: ssh -t gives one, and a command sent without a terminal is refused.",
        "Untuk masuk kembali, login lewat SSH dengan terminal lalu pasang mode lain. Zoyya meminta kata sandi atau kode Anda di terminal itu: ssh -t menyediakannya, dan perintah yang dikirim tanpa terminal ditolak.",
      ),
      cmd("ssh -t host.example sudo zoyya config set mode silent-allow"),
      h("gone", "When zoyyad stops", "Saat zoyyad berhenti"),
      p(
        "3 seconds after zoyyad stops, a strict mode lets only DNS and localhost through. silent-allow lets everything through.",
        "3 detik setelah zoyyad berhenti, mode ketat hanya meloloskan DNS dan localhost. silent-allow meloloskan semuanya.",
      ),
      p(
        "If zoyyad cannot start again in a strict mode, open the network at the console as root:",
        "Jika zoyyad tidak bisa berjalan lagi dalam mode ketat, buka jaringan dari konsol sebagai root:",
      ),
      cmd("sudo systemctl disable --now zoyyad", "sudo rm -r /sys/fs/bpf/zoyya", "sudo nft delete table inet zoyya"),
      p(
        "The first line stops zoyyad and keeps it from starting at boot. The second detaches its programs. The third removes the table a strict mode left behind; if there is none, nft says so and nothing changes.",
        "Baris pertama menghentikan zoyyad dan mencegahnya berjalan saat boot. Baris kedua melepas programnya. Baris ketiga menghapus tabel yang ditinggalkan mode ketat; jika tidak ada, nft memberi tahu dan tidak ada yang berubah.",
      ),
      p(
        "A reboot also opens the network until zoyyad runs again. Then fix /etc/zoyya/rules.toml, or remove Zoyya: removing the package opens the network without a reboot.",
        "Reboot juga membuka jaringan sampai zoyyad berjalan lagi. Lalu perbaiki /etc/zoyya/rules.toml, atau hapus Zoyya: menghapus paketnya membuka jaringan tanpa reboot.",
      ),
    ],
  },
  {
    slug: "troubleshooting",
    title: { en: "Troubleshooting Zoyya", id: "Pemecahan masalah Zoyya" },
    description: {
      en: "What to do when a Zoyya command fails: the check to run first, the common error codes, and the way out when a strict mode blocks the network.",
      id: "Yang perlu dilakukan saat perintah Zoyya gagal: pemeriksaan pertama, kode error yang umum, dan jalan keluar saat mode ketat memblokir jaringan.",
    },
    blocks: [
      h("first", "Run the check first", "Jalankan pemeriksaan dulu"),
      cmd("zoyya doctor"),
      p("It checks the service, its folders, the config files and the sensor. It gives a fix for each fault.", "Perintah ini memeriksa layanan, foldernya, file konfigurasi, dan sensornya. Ia memberi perbaikan untuk setiap gangguan."),
      h("codes", "Read the error code", "Baca kode error-nya"),
      p(
        "Every error has a code and an exit code. The error index lists them all. The common ones:",
        "Setiap error punya kode dan kode keluar. Indeks error mendaftar semuanya. Yang umum:",
      ),
      list(
        ["SERVICE_UNREACHABLE: zoyyad does not answer. Start it with sudo zoyya service start.", "SERVICE_UNREACHABLE: zoyyad tidak menjawab. Jalankan dengan sudo zoyya service start."],
        ["ADMIN_REQUIRED: the command needs sudo. The answer gives the full command to paste.", "ADMIN_REQUIRED: perintah ini butuh sudo. Jawabannya memberi perintah lengkap untuk ditempel."],
        [
          "NEEDS_PERSON: the change needs your yes. Run it yourself at a terminal, not through an AI agent.",
          "NEEDS_PERSON: perubahan ini butuh persetujuan Anda. Jalankan sendiri di terminal, bukan lewat agen AI.",
        ],
        ["NOT_BUILT: the command is Coming soon.", "NOT_BUILT: perintah itu Segera hadir."],
      ),
      h("json", "Read errors in a script", "Membaca error dalam skrip"),
      p(
        "Add -o json to any command. A failure has ok set to false and an error with its code, a message and a hint.",
        "Tambahkan -o json ke perintah apa pun. Kegagalan punya ok bernilai false dan error berisi kode, pesan, dan petunjuk.",
      ),
      cmd("zoyya status -o json"),
      h("closed", "The network is closed", "Jaringan tertutup"),
      p("If a strict mode blocks what you need, set the default mode:", "Jika mode ketat memblokir yang Anda butuhkan, pasang mode bawaan:"),
      cmd("sudo zoyya config set mode silent-allow"),
      p(
        "Over SSH this works too: Zoyya does not touch connections that come in, so you can still log in. Use a terminal (ssh -t): Zoyya asks for your password or a code on it. The rules and modes guide says what a strict mode does to a remote session.",
        "Lewat SSH cara ini juga berfungsi: Zoyya tidak menyentuh sambungan yang masuk, jadi Anda tetap bisa login. Pakai terminal (ssh -t): Zoyya meminta kata sandi atau kode Anda di sana. Panduan aturan dan mode menjelaskan pengaruh mode ketat pada sesi jarak jauh.",
      ),
      p("If zoyyad does not run at all, open the network at the console:", "Jika zoyyad tidak berjalan sama sekali, buka jaringan dari konsol:"),
      cmd("sudo systemctl disable --now zoyyad", "sudo rm -r /sys/fs/bpf/zoyya", "sudo nft delete table inet zoyya"),
      p(
        "The last line is needed only when a strict mode left its table. The rules and modes guide says what each line does.",
        "Baris terakhir hanya dibutuhkan saat mode ketat meninggalkan tabelnya. Panduan aturan dan mode menjelaskan fungsi setiap baris.",
      ),
      h("log", "Read the log of Zoyya itself", "Membaca log Zoyya sendiri"),
      cmd("zoyya service read --since 30m"),
      h("help", "Still stuck", "Masih buntu"),
      { kind: "help" },
    ],
  },
]
