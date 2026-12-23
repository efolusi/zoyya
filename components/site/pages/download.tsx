import { Art } from "../art"
import { tr } from "../chrome"
import { I } from "../icon"
import { Brand, Btn, Ready, Soon, Win } from "../parts"
import type { Lang } from "@/lib/site/i18n"
import { RELEASE_DOWNLOAD as RELEASE, RELEASE_TAG, RELEASE_URL, REPO_URL } from "@/lib/addresses"

export function DownloadPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <>
      <section className="page-hero" data-enter="">
        <div className="wrap ph-grid">
          <div className="ph-copy hero-text">
            <h1 className="t-display">{t("Get the zoyya command line", "Dapatkan baris perintah zoyya")}</h1>
            <p className="t-lead enter">
              {t(
                "Install zoyya on Linux from a deb or rpm package, for amd64 or arm64. macOS, Windows and the apps: Coming soon.",
                "Pasang zoyya di Linux dari paket deb atau rpm, untuk amd64 atau arm64. macOS, Windows, dan aplikasinya: Segera hadir.",
              )}
            </p>
            <div className="actions enter">
              <Btn href={RELEASE_URL} icon="download" kind="primary">
                {t(`Download ${RELEASE_TAG}`, `Unduh ${RELEASE_TAG}`)}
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
                "A laptop and the zoyya package beside it, with the path from the package into the laptop: the command line, installed from its package.",
                "Laptop dan paket zoyya di sampingnya, dengan jalur dari paket ke laptop: baris perintah, dipasang dari paketnya.",
              )}
            />
          </div>
        </div>
      </section>

      <section className="sec" id="build">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("Ways to install zoyya", "Cara memasang zoyya")}</h2>
          </div>
          <div className="cards3 sec-body ways">
            <div className="card way">
              <div className="head">
                <span className="logo-chip">
                  <Brand name="linux-tux" title="Linux" size={26} />
                </span>
                <Ready>{t("Available", "Tersedia")}</Ready>
              </div>
              <h3 className="t-h3">Linux</h3>
              <p className="t-small">
                {t(
                  "A deb or an rpm, then the service. The package starts nothing until you run service install.",
                  "Paket deb atau rpm, lalu layanannya. Paket tidak menjalankan apa pun sampai Anda menjalankan service install.",
                )}
              </p>
              <Win lang={lang} icon="terminal" name={t("Terminal", "Terminal")} copy="pkg-cmd">
                <pre id="pkg-cmd">
                  <span className="p">$</span> R={RELEASE}{"\n"}
                  <span className="c"># Debian, Ubuntu {t("(on arm64: arm64 for amd64)", "(di arm64: arm64 untuk amd64)")}</span>
                  {"\n"}
                  <span className="p">$</span> curl -LO $R/<span className="fn">zoyya_0.1.1_amd64.deb</span>{"\n"}
                  <span className="p">$</span> sudo apt install <span className="fn">./zoyya_0.1.1_amd64.deb</span>{"\n"}
                  <span className="c"># Fedora, RHEL {t("(on arm64: aarch64 for x86_64)", "(di arm64: aarch64 untuk x86_64)")}</span>
                  {"\n"}
                  <span className="p">$</span> curl -LO $R/<span className="fn">zoyya-0.1.1-1.x86_64.rpm</span>{"\n"}
                  <span className="p">$</span> sudo dnf install <span className="fn">./zoyya-0.1.1-1.x86_64.rpm</span>{"\n"}
                  <span className="p">$</span> sudo zoyya service install{"\n"}
                  <span className="c"># {t("Any Linux, the archive (on arm64: linux_arm64)", "Linux apa pun, arsipnya (di arm64: linux_arm64)")}</span>
                  {"\n"}
                  <span className="p">$</span> curl -LO $R/<span className="fn">zoyya_0.1.1_linux_amd64.tar.gz</span>{"\n"}
                  <span className="p">$</span> tar -xzf <span className="fn">zoyya_0.1.1_linux_amd64.tar.gz</span>
                </pre>
              </Win>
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
                  "With Go, the release go.mod names. make gate builds the command line; go build builds the service.",
                  "Dengan Go, versi yang disebut go.mod. make gate membangun baris perintah; go build membangun layanannya.",
                )}
              </p>
              <Win lang={lang} icon="terminal" name={t("Terminal", "Terminal")} copy="src-cmd">
                <pre id="src-cmd">
                  <span className="p">$</span> git clone {REPO_URL}
                  {"\n"}
                  <span className="p">$</span> cd zoyya &amp;&amp; make gate{"\n"}
                  <span className="p">$</span> go build ./cmd/zoyyad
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
                  "Baris perintah lewat Homebrew, dengan aplikasi induk kecil bertanda tangan yang menyalakan filter jaringan. Satu pemasang dan satu layanan Windows.",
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
              <pre id="verify-cmd">
                <span className="p">$</span> R={RELEASE}{"\n"}
                <span className="p">$</span> curl -LO $R/SHA256SUMS{"\n"}
                <span className="p">$</span> curl -LO $R/<span className="fn">zoyya_0.1.1_amd64.deb</span>{"\n"}
                <span className="p">$</span> sha256sum -c --ignore-missing SHA256SUMS{"\n"}
                <span className="p">$</span> gh attestation verify <span className="fn">zoyya_0.1.1_amd64.deb</span> --repo sgnd/zoyya --signer-workflow sgnd/zoyya/.github/workflows/release.yml{"\n"}
                <span className="c">
                  # {t("on arm64:", "di arm64:")} <span className="fn">zoyya_0.1.1_arm64.deb</span>
                </span>
              </pre>
            </Win>
          </div>
        </div>
      </section>

      <section className="sec sunken" id="needs">
        <div className="wrap grid need">
          <div className="need-copy">
            <h2 className="t-h2">{t("What the zoyya sensor needs", "Yang dibutuhkan sensor zoyya")}</h2>
            <p className="t-lead">{t("zoyya doctor checks the service, its folders and what the sensor found, and gives a fix for each fault.", "zoyya doctor memeriksa layanan, map-mapnya, dan temuan sensor, lalu memberi perbaikan untuk setiap gangguan.")}</p>
          </div>
          <div className="need-list">
            <div className="card">
              {(
                [
                  ["cpu", ["Linux 5.9 or later", "Linux 5.9 atau yang lebih baru"], ["With kernel BTF and cgroup v2.", "Dengan BTF kernel dan cgroup v2."]],
                  [
                    "user",
                    ["systemd, and polkit 125 or newer", "systemd, dan polkit 125 atau yang lebih baru"],
                    [
                      "systemd runs zoyyad. polkit asks for an admin's password before a change that loosens; without it, zoyya asks for a typed code.",
                      "systemd menjalankan zoyyad. polkit meminta kata sandi admin sebelum perubahan yang melonggarkan; tanpa polkit, zoyya meminta kode yang diketik.",
                    ],
                  ],
                  [
                    "key",
                    ["Root for zoyyad", "Root untuk zoyyad"],
                    ["The service runs as root; the command line talks to it over a local socket.", "Layanan berjalan sebagai root; baris perintah berbicara dengannya lewat soket lokal."],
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
            <h2 className="t-h2">{t("The zoyya apps", "Aplikasi zoyya")}</h2>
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
                ["cloud", "zoyya Cloud", "zoyya Cloud", ["Rules and profiles on all your devices, end-to-end encrypted.", "Aturan dan profil di semua perangkat Anda, terenkripsi ujung ke ujung."]],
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
