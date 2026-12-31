import { Art } from "../art"
import { tr } from "../chrome"
import { I } from "../icon"
import { AttestNote, Brand, Btn, Ready, Soon, Win } from "../parts"
import { InstallTabs } from "../install-tabs"
import { fileOf, SIGNER_WORKFLOW, TESTED_ON } from "@/lib/install"
import type { Lang } from "@/lib/site/i18n"
import { RELEASE_DOWNLOAD as RELEASE, RELEASE_TAG, RELEASE_URL, REPO_URL } from "@/lib/addresses"

const DEB = fileOf("deb", "amd64")

export function DownloadPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <>
      <section className="page-hero" data-enter="">
        <div className="wrap ph-grid">
          <div className="ph-copy hero-text">
            <h1 className="t-display">{t("Get the Zoyya command line", "Dapatkan command line Zoyya")}</h1>
            <p className="t-lead enter">
              {t(
                "Install Zoyya on Linux from a deb or rpm package, for amd64 or arm64. macOS, Windows and the apps: Coming soon.",
                "Pasang Zoyya di Linux dari paket deb atau rpm, untuk amd64 atau arm64. macOS, Windows, dan aplikasinya: Segera hadir.",
              )}
            </p>
            <div className="actions enter">
              <Btn href={RELEASE_URL} icon="download" kind="primary">
                {t("Download the Linux packages", "Unduh paket Linux")}
              </Btn>
              <Btn href={REPO_URL} icon="github" kind="secondary">
                {t("View the source", "Lihat kode sumber")}
              </Btn>
            </div>
          </div>
          <div className="ph-art enter-art">
            <Art
              name="download"
              label={t(
                "A laptop and the Zoyya package beside it, with the path from the package into the laptop: the command line, installed from its package.",
                "Laptop dan paket Zoyya di sampingnya, dengan jalur dari paket ke laptop: command line, dipasang dari paketnya.",
              )}
            />
          </div>
        </div>
      </section>

      <section className="sec" id="build">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("Ways to install Zoyya", "Cara memasang Zoyya")}</h2>
          </div>
          <div className="sec-body ways">
            <div className="card way way-linux">
              <div className="head">
                <span className="logo-chip">
                  <Brand name="linux-tux" title="Linux" size={26} />
                </span>
                <Ready>{t("Available", "Tersedia")}</Ready>
              </div>
              <h3 className="t-h3">Linux</h3>
              <p className="t-small">
                {t(
                  "A deb, an rpm or the archive, for amd64 or arm64: download, check the sum, install, then start the service. The package starts nothing until you run service install.",
                  "Paket deb, rpm, atau arsip, untuk amd64 atau arm64: unduh, cocokkan checksum, pasang, lalu jalankan layanannya. Paket tidak menjalankan apa pun sampai Anda menjalankan service install.",
                )}
              </p>
              <InstallTabs lang={lang} />
            </div>
            <div className="card way">
              <div className="head">
                <span className="logo-chip">
                  <Brand name="github" title="GitHub" size={26} />
                </span>
                <Ready>{t("Available", "Tersedia")}</Ready>
              </div>
              <h3 className="t-h3">{t("From source", "Dari kode sumber")}</h3>
              <p className="t-small">
                {t(
                  "Needs Go, the version on the toolchain line of go.mod. Build zoyya and zoyyad into one folder, then install the service from there: it copies both to /usr/local and starts zoyyad, as from the archive. It refuses a folder that another account could change, so the chmod line closes yours.",
                  "Butuh Go, versi yang tertulis di baris toolchain pada go.mod. Bangun zoyya dan zoyyad ke satu folder, lalu pasang layanannya dari sana: perintah itu menyalin keduanya ke /usr/local dan menjalankan zoyyad, sama seperti dari arsip. Perintah itu menolak folder yang bisa diubah akun lain, jadi baris chmod menutup folder Anda.",
                )}
              </p>
              <Win lang={lang} icon="terminal" name={t("Terminal", "Terminal")} copy="src-cmd">
                <pre id="src-cmd" className="cmd" tabIndex={0}>
                  <span className="p">$</span> git clone --branch {RELEASE_TAG} {REPO_URL}
                  {"\n"}
                  <span className="p">$</span> cd zoyya{"\n"}
                  <span className="p">$</span> go build -o bin/zoyya ./cmd/zoyya{"\n"}
                  <span className="p">$</span> go build -o bin/zoyyad ./cmd/zoyyad{"\n"}
                  <span className="p">$</span> chmod go-w . bin bin/*{"\n"}
                  <span className="p">$</span> sudo ./bin/zoyya service install{"\n"}
                  <span className="p">$</span> zoyya status
                </pre>
              </Win>
            </div>
            <div className="card way" data-soon-block="">
              <div className="head">
                <span className="logo-chip">
                  <Brand name="homebrew" title="Homebrew" size={26} />
                </span>
              </div>
              <h3 className="t-h3">{t("macOS and Windows", "macOS dan Windows")}</h3>
              <p className="t-small">
                {t(
                  "The command line by Homebrew, with a small signed host app that turns on the network filter. One installer and one Windows service.",
                  "Command line lewat Homebrew, dengan aplikasi induk kecil bertanda tangan yang menyalakan filter jaringan. Satu pemasang dan satu layanan Windows.",
                )}
              </p>
              <ul className="soon-rows">
                <li>
                  <I name="laptop" size={20} />
                  <span className="name">macOS, Homebrew</span>
                  <Soon lang={lang} />
                </li>
                <li>
                  <I name="laptop" size={20} />
                  <span className="name">{t("Windows, installer", "Windows, pemasang")}</span>
                  <Soon lang={lang} />
                </li>
              </ul>
            </div>
          </div>
          <div className="sec-body verify">
            <h3 className="t-h3">{t("Check the download first", "Periksa unduhan lebih dulu")}</h3>
            <p className="t-small">
              {t(
                "Each package is attested by the release workflow of the repository, and its sum is in SHA256SUMS. Compare the sum, then verify where it was built.",
                "Setiap paket membawa atestasi dari alur kerja rilis repositori, dan checksum-nya ada di SHA256SUMS. Cocokkan checksum-nya, lalu verifikasi tempat paket itu dibangun.",
              )}
            </p>
            <p className="t-small soon-line">
              {t("Signing with a package key", "Penandatanganan dengan kunci paket")} <Soon lang={lang} />
            </p>
            <Win lang={lang} icon="terminal" name={t("Terminal", "Terminal")} copy="verify-cmd">
              <pre id="verify-cmd" className="cmd" tabIndex={0}>
                <span className="p">$</span> R={RELEASE}{"\n"}
                <span className="p">$</span> curl -LO $R/SHA256SUMS{"\n"}
                <span className="p">$</span> curl -LO $R/<span className="fn">{DEB}</span>{"\n"}
                <span className="p">$</span> sha256sum -c --ignore-missing SHA256SUMS{"\n"}
                <span className="p">$</span> gh attestation verify <span className="fn">{DEB}</span> --repo sgnd/zoyya \{"\n"}
                {"    "}--signer-workflow {SIGNER_WORKFLOW}{"\n"}
                <span className="c">
                  # {t("on arm64:", "di arm64:")} <span className="fn">{fileOf("deb", "arm64")}</span>
                </span>
              </pre>
            </Win>
            <AttestNote lang={lang} className="t-small install-note" />
          </div>
        </div>
      </section>

      <section className="sec sunken" id="needs">
        <div className="wrap grid need">
          <div className="need-copy">
            <h2 className="t-h2">{t("What the Zoyya sensor needs", "Yang dibutuhkan sensor Zoyya")}</h2>
            <p className="t-lead">{t("zoyya doctor checks the service, its folders and what the sensor found, and gives a fix for each fault.", "zoyya doctor memeriksa layanan, folder-foldernya, dan temuan sensor, lalu memberi perbaikan untuk setiap gangguan.")}</p>
          </div>
          <div className="need-list">
            <div className="card">
              {(
                [
                  [
                    "cpu",
                    ["Linux 5.9 or later", "Linux 5.9 atau yang lebih baru"],
                    [`With kernel BTF and cgroup v2. ${TESTED_ON.en}`, `Dengan BTF kernel dan cgroup v2. ${TESTED_ON.id}`],
                  ],
                  [
                    "user",
                    ["systemd, and polkit 125 or newer", "systemd, dan polkit 125 atau yang lebih baru"],
                    [
                      "systemd runs zoyyad. polkit asks for an admin's password before a change that loosens. The deb and rpm need polkit 125 or newer; an install from the archive or from source needs 126 or newer, which reads the action it puts in /usr/local. Without it, Zoyya asks for a typed code.",
                      "systemd menjalankan zoyyad. polkit meminta kata sandi admin sebelum perubahan yang melonggarkan. Paket deb dan rpm butuh polkit 125 atau yang lebih baru; pemasangan dari arsip atau dari kode sumber butuh 126 atau yang lebih baru, yang membaca aksi yang ditaruhnya di /usr/local. Tanpa polkit, Zoyya meminta kode yang diketik.",
                    ],
                  ],
                  [
                    "key",
                    ["Root for zoyyad", "Root untuk zoyyad"],
                    ["The service runs as root; the command line talks to it over a local socket.", "Layanan berjalan sebagai root; command line berbicara dengannya lewat soket lokal."],
                  ],
                ] as const
              ).map(([icon, title, body]) => (
                <div className="need-row" key={icon}>
                  <span className="disc">
                    <I name={icon} size={18} />
                  </span>
                  <div>
                    <b>{t(title[0], title[1])}</b>
                    <p className="t-small">{t(body[0], body[1])}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="sec" id="apps">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("The Zoyya apps", "Aplikasi Zoyya")}</h2>
            <p className="t-lead">{t("The paid plan, on the same engine and the same rules.", "Paket berbayar, di atas mesin dan aturan yang sama.")}</p>
          </div>
          <div className="cards3 sec-body apps">
            {(
              [
                [
                  "laptop",
                  "Mac",
                  "Mac",
                  [
                    "The question at the moment of the connection, the map, the traffic chart and the menu bar.",
                    "Pertanyaan pada saat sambungan terjadi, peta, grafik lalu lintas, dan bilah menu.",
                  ],
                ],
                [
                  "smartphone",
                  "iPhone and iPad",
                  "iPhone dan iPad",
                  ["Blocklists and your own rules on the device; answer a question of your Mac.", "Daftar blokir dan aturan Anda sendiri di perangkat; jawab pertanyaan Mac Anda."],
                ],
                ["cloud", "Zoyya Cloud", "Zoyya Cloud", ["Rules and profiles on all your devices, end-to-end encrypted.", "Aturan dan profil di semua perangkat Anda, terenkripsi ujung ke ujung."]],
              ] as const
            ).map(([icon, en, id, body]) => (
              <div className="card app" key={icon} data-soon-block="">
                <div className="head">
                  <span className="disc">
                    <I name={icon} size={22} />
                  </span>
                  <Soon lang={lang} />
                </div>
                <h3 className="t-h4">{t(en, id)}</h3>
                <p className="t-small">{t(body[0], body[1])}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
