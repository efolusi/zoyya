import { Art } from "../art"
import { tr } from "../chrome"
import { I } from "../icon"
import { Brand, Btn, Ready, Soon, Win } from "../parts"
import type { Lang } from "@/lib/site/i18n"
import { REPO_URL } from "@/lib/addresses"

export function DownloadPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <>
      <section className="page-hero" data-enter="">
        <div className="wrap ph-grid">
          <div className="ph-copy hero-text">
            <h1 className="t-display enter">{t("Get the zoyya command line", "Dapatkan baris perintah zoyya")}</h1>
            <p className="t-lead enter">
              {t(
                "Build zoyya and zoyyad from source with Go. The packages and the apps: Coming soon.",
                "Bangun zoyya dan zoyyad dari kode sumber dengan Go. Paket dan aplikasinya: Segera hadir.",
              )}
            </p>
            <div className="actions enter">
              <Btn href="#build" icon="terminal" kind="primary">
                {t("Build from source", "Bangun dari kode sumber")}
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
                "A laptop and the zoyya package beside it, with the path from the package into the laptop: the command line, built from its source.",
                "Laptop dan paket zoyya di sampingnya, dengan jalur dari paket ke laptop: baris perintah, dibangun dari kode sumbernya.",
              )}
            />
          </div>
        </div>
      </section>

      <section className="sec" id="build">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("Three ways to install zoyya", "Tiga cara memasang zoyya")}</h2>
          </div>
          <div className="cards3 sec-body ways">
            <div className="card way">
              <div className="head">
                <span className="logo-chip">
                  <Brand name="github" title="GitHub" size={26} />
                </span>
                <Ready>{t("Available", "Tersedia")}</Ready>
              </div>
              <h3 className="t-h3">{t("From source", "Dari kode sumber")}</h3>
              <p className="t-small">{t("make gate builds the command line; go build builds the service.", "make gate membangun baris perintah; go build membangun layanannya.")}</p>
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
                <Soon lang={lang} />
              </div>
              <h3 className="t-h3">macOS</h3>
              <p className="t-small">
                {t(
                  "The command line by Homebrew, with a small signed host app that turns on the network filter. You approve it once in System Settings.",
                  "Baris perintah lewat Homebrew, dengan aplikasi induk kecil bertanda tangan yang menyalakan filter jaringan. Anda menyetujuinya sekali di Pengaturan Sistem.",
                )}
              </p>
            </div>
            <div className="card way" data-soon-block="">
              <div className="head">
                <span className="logo-chip">
                  <Brand name="linux-tux" title="Linux" size={26} />
                </span>
                <Soon lang={lang} />
              </div>
              <h3 className="t-h3">{t("Linux and Windows", "Linux dan Windows")}</h3>
              <p className="t-small">
                {t(
                  "One package and one systemd unit on Linux. One installer and one Windows service.",
                  "Satu paket dan satu unit systemd di Linux. Satu pemasang dan satu layanan Windows.",
                )}
              </p>
            </div>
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
                  ["code", ["Go, to build", "Go, untuk membangun"], ["The version go.mod names.", "Versi yang disebut go.mod."]],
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
