import type { ReactNode } from "react"
import { Art } from "../art"
import { tr } from "../chrome"
import { I } from "../icon"
import { SOON, Soon } from "../parts"
import type { Lang } from "@/lib/site/i18n"

/**
 * The pages the facts of the other two firewalls were read from, on the dates the note under the table names.
 * They stay on this page only: the site names other firewall products on the compare page alone.
 */
export const SOURCES = {
  lsHome: "https://www.obdev.at/products/littlesnitch/index.html",
  lsHelp6: "https://help.obdev.at/littlesnitch6/",
  lsHelp7: "https://help.obdev.at/littlesnitch7/",
  lsLinux: "https://obdev.at/products/littlesnitch-linux/index.html",
  luluHome: "https://objective-see.org/products/lulu.html",
  luluReleases: "https://github.com/objective-see/LuLu/releases",
} as const

export function ComparePage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  // a cell's text, and under it the chip that names what is Coming soon
  const soon = (text: ReactNode, chip: string) => (
    <>
      <p className="cell-text">{text}</p>
      <div className="badges">
        <Soon lang={lang} text={chip} />
      </div>
    </>
  )
  return (
    <>
      <section className="page-hero" data-enter="">
        <div className="wrap ph-grid">
          <div className="ph-copy hero-text">
            <h1 className="t-display">{t("Zoyya next to Little Snitch and LuLu", "Zoyya di samping Little Snitch dan LuLu")}</h1>
            <p className="t-lead enter">
              {t(
                "Three firewalls that work per program. The facts below come from each product's own pages; nothing here is a judgement.",
                "Tiga firewall yang bekerja per program. Fakta di bawah diambil dari halaman masing-masing produk; tidak ada yang berupa penilaian.",
              )}
            </p>
          </div>
          <div className="ph-art enter-art">
            <Art
              name="compare"
              label={t(
                "Three firewalls, each on its own island with a gate of its own. Little Snitch and LuLu each guard a laptop with a plain gate. The Zoyya island, the one gate with the Z, adds what is its own: the rule file, the command line and an AI agent beside it.",
                "Tiga firewall, masing-masing di pulaunya sendiri dengan gerbangnya sendiri. Little Snitch dan LuLu masing-masing menjaga sebuah laptop dengan gerbang polos. Pulau Zoyya, satu-satunya gerbang dengan huruf Z, menambahkan miliknya sendiri: file aturan, command line, dan agen AI di sampingnya.",
              )}
            />
          </div>
        </div>
      </section>

      <section className="sec" id="facts">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("The three firewalls, fact by fact", "Tiga firewall, fakta demi fakta")}</h2>
          </div>
          <div className="sec-body table-scroll" role="region" tabIndex={0} aria-label={t("The comparison table", "Tabel perbandingan")}>
            <table className="table cmp" role="table">
              <thead role="rowgroup">
                <tr role="row">
                  <th scope="col" role="columnheader">{t("Fact", "Fakta")}</th>
                  <th scope="col" role="columnheader" className="z">
                    Zoyya
                  </th>
                  <th scope="col" role="columnheader">Little Snitch</th>
                  <th scope="col" role="columnheader">LuLu</th>
                </tr>
              </thead>
              <tbody role="rowgroup">
                <tr role="row">
                  <th scope="row" role="rowheader">{t("Licence", "Lisensi")}</th>
                  <td role="cell" data-label="Zoyya" className="z">{t("Open source, AGPL-3.0; kernel programs GPL-2.0-only", "Sumber terbuka, AGPL-3.0; program kernel GPL-2.0-only")}</td>
                  <td role="cell" data-label="Little Snitch">
                    {t(
                      "Closed and paid on macOS. On Linux: free, its eBPF program and web interface GPLv2, its daemon closed",
                      "Tertutup dan berbayar di macOS. Di Linux: gratis, program eBPF dan antarmuka webnya GPLv2, daemonnya tertutup",
                    )}
                  </td>
                  <td role="cell" data-label="LuLu">{t("Open source, GPL-3.0", "Sumber terbuka, GPL-3.0")}</td>
                </tr>
                <tr role="row">
                  <th scope="row" role="rowheader">{t("Systems", "Sistem")}</th>
                  <td role="cell" data-label="Zoyya" className="z">
                    {soon("Linux", t(`macOS, Windows: ${SOON.en}`, `macOS, Windows: ${SOON.id}`))}
                  </td>
                  <td role="cell" data-label="Little Snitch">macOS; Linux</td>
                  <td role="cell" data-label="LuLu">{t("macOS 10.15 and later", "macOS 10.15 dan yang lebih baru")}</td>
                </tr>
                <tr role="row">
                  <th scope="row" role="rowheader">{t("Traffic", "Lalu lintas")}</th>
                  <td role="cell" data-label="Zoyya" className="z">
                    {soon(t("Outgoing", "Keluar"), t(`Rules by direction: ${SOON.en}`, `Aturan per arah: ${SOON.id}`))}
                  </td>
                  <td role="cell" data-label="Little Snitch">{t("Outgoing and incoming", "Keluar dan masuk")}</td>
                  <td role="cell" data-label="LuLu">{t("Outgoing", "Keluar")}</td>
                </tr>
                <tr role="row">
                  <th scope="row" role="rowheader">{t("Blocking", "Pemblokiran")}</th>
                  <td role="cell" data-label="Zoyya" className="z">
                    {soon(
                      t("Allows or denies each connection by your rules", "Mengizinkan atau menolak setiap sambungan lewat aturan Anda"),
                      t(`Asking you: ${SOON.en}`, `Bertanya kepada Anda: ${SOON.id}`),
                    )}
                  </td>
                  <td role="cell" data-label="Little Snitch">{t("Allows or denies each connection", "Mengizinkan atau menolak setiap sambungan")}</td>
                  <td role="cell" data-label="LuLu">{t("Allows or denies each connection", "Mengizinkan atau menolak setiap sambungan")}</td>
                </tr>
                <tr role="row">
                  <th scope="row" role="rowheader">{t("Way to use it", "Cara memakainya")}</th>
                  <td role="cell" data-label="Zoyya" className="z">
                    {soon(t("A command line and a service", "Command line dan layanan"), t(`Apps: ${SOON.en}`, `Aplikasi: ${SOON.id}`))}
                  </td>
                  <td role="cell" data-label="Little Snitch">{t("An app with windows; a command line tool", "Aplikasi berjendela; alat command line")}</td>
                  <td role="cell" data-label="LuLu">{t("An app with windows", "Aplikasi berjendela")}</td>
                </tr>
                <tr role="row">
                  <th scope="row" role="rowheader">{t("Rules", "Aturan")}</th>
                  <td role="cell" data-label="Zoyya" className="z">
                    {t("One text file, rules.toml, fit for git; import from Little Snitch and LuLu", "Satu file teks, rules.toml, cocok untuk git; impor dari Little Snitch dan LuLu")}
                  </td>
                  <td role="cell" data-label="Little Snitch">{t("Rules, profiles and blocklists in the app", "Aturan, profil, dan daftar blokir di aplikasi")}</td>
                  <td role="cell" data-label="LuLu">{t("Rules in the app", "Aturan di aplikasi")}</td>
                </tr>
                <tr role="row">
                  <th scope="row" role="rowheader">{t("AI agents", "Agen AI")}</th>
                  <td role="cell" data-label="Zoyya" className="z">
                    <span className="yes">{t("An agent reads and tightens; only a person loosens", "Agen membaca dan mengetatkan; hanya manusia yang melonggarkan")}</span>
                  </td>
                  <td role="cell" data-label="Little Snitch">{t("Not a part of the product", "Bukan bagian dari produk")}</td>
                  <td role="cell" data-label="LuLu">{t("Not a part of the product", "Bukan bagian dari produk")}</td>
                </tr>
                <tr role="row">
                  <th scope="row" role="rowheader">{t("A command with named hosts only", "Perintah yang hanya ke host tertentu")}</th>
                  <td role="cell" data-label="Zoyya" className="z" data-soon-block="">
                    {soon(
                      <code data-cmd="run" data-state="soon">
                        zoyya run --allow
                      </code>,
                      t(`zoyya run: ${SOON.en}`, `zoyya run: ${SOON.id}`),
                    )}
                  </td>
                  <td role="cell" data-label="Little Snitch">{t("Not a part of the product", "Bukan bagian dari produk")}</td>
                  <td role="cell" data-label="LuLu">{t("Not a part of the product", "Bukan bagian dari produk")}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="t-small src" data-sources="">
            {lang === "en" ? (
              <>
                Little Snitch: <a href={SOURCES.lsHome}>obdev.at</a>, its help for <a href={SOURCES.lsHelp6}>version 6</a> and <a href={SOURCES.lsHelp7}>version 7</a>{" "}
                and its <a href={SOURCES.lsLinux}>Linux page</a>. LuLu: <a href={SOURCES.luluHome}>objective-see.org</a> and its{" "}
                <a href={SOURCES.luluReleases}>releases on GitHub</a>. Read on 2026-11-25 and 2026-12-14.
              </>
            ) : (
              <>
                Little Snitch: <a href={SOURCES.lsHome}>obdev.at</a>, bantuannya untuk <a href={SOURCES.lsHelp6}>versi 6</a> dan <a href={SOURCES.lsHelp7}>versi 7</a>{" "}
                serta <a href={SOURCES.lsLinux}>halaman Linux-nya</a>. LuLu: <a href={SOURCES.luluHome}>objective-see.org</a> dan{" "}
                <a href={SOURCES.luluReleases}>rilisnya di GitHub</a>. Dibaca pada 2026-11-25 dan 2026-12-14.
              </>
            )}
          </p>
        </div>
      </section>

      <section className="sec sunken" id="when">
        <div className="wrap grid when">
          <div className="when-copy">
            <h2 className="t-h2">{t("When Zoyya is the right firewall", "Kapan Zoyya firewall yang tepat")}</h2>
            <p className="t-lead">{t("And when one of the other two fits you better.", "Dan kapan salah satu dari dua lainnya lebih cocok untuk Anda.")}</p>
          </div>
          <div className="when-list">
            {(
              [
                [
                  "terminal",
                  ["You live in a terminal", "Anda bekerja di terminal"],
                  [
                    "You want rules you can read, diff and keep in git, and output a script can parse.",
                    "Anda ingin aturan yang bisa dibaca, dibandingkan, dan disimpan di git, serta keluaran yang bisa diurai skrip.",
                  ],
                ],
                [
                  "bot",
                  ["You run AI agents", "Anda menjalankan agen AI"],
                  ["You want an agent to see and tighten the rules, and never to loosen them.", "Anda ingin agen bisa melihat dan mengetatkan aturan, dan tidak pernah melonggarkannya."],
                ],
                [
                  "monitor",
                  ["You want windows and a map today", "Anda ingin jendela dan peta hari ini"],
                  [
                    "On a Mac, Little Snitch and LuLu ship that now. The Zoyya apps: Coming soon.",
                    "Di Mac, Little Snitch dan LuLu sudah menyediakannya sekarang. Aplikasi Zoyya: Segera hadir.",
                  ],
                ],
              ] as const
            ).map(([icon, title, body]) => (
              <div className="card when-item" key={icon}>
                <span className="disc">
                  <I name={icon} size={22} />
                </span>
                <div>
                  <b>{t(title[0], title[1])}</b>
                  <p className="t-small">{t(body[0], body[1])}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
