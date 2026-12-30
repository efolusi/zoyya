import { Art } from "../art"
import { tr } from "../chrome"
import { I } from "../icon"
import { Brand, Btn, Ready, SOON, Soon, Win } from "../parts"
import { Search } from "../docs/pages"
import type { Lang } from "@/lib/site/i18n"
import { commandOf, isBuilt, OUTPUT } from "@/lib/cli/table"
import { IMPORT_FORMATS_URL, README_URL } from "@/lib/addresses"
import { DOCS_HEADLINE } from "@/lib/seo/json-ld"
import { COMMANDS_PAGE, ERRORS_PAGE, GUIDE_PAGES, docPath, restOf, type DocPage } from "@/lib/docs/site"

/**
 * The five commands of the first use: the lines under "Start here" of `zoyya --help`, word for word and in
 * its order (test/cli-table.test.ts holds them to the help), with what each does.
 */
export const FIRST_STEPS = [
  ["sudo zoyya service install", "Enables zoyyad at boot and starts it, with its sensor.", "Mengaktifkan zoyyad saat boot dan menjalankannya, beserta sensornya."],
  [
    "zoyya status",
    "The mode, the profile, the rules in force, the log and who zoyyad takes you for.",
    "Mode, profil, aturan yang berlaku, log, dan siapa Anda menurut zoyyad.",
  ],
  ["zoyya connection list --follow", "The connections Zoyya has seen, live.", "Sambungan yang dilihat Zoyya, secara langsung."],
  ["zoyya connection list --group program", "The connections, one row per program.", "Sambungan, satu baris per program."],
  ["zoyya doctor", "The service, its folders and the sensor, with a fix for each fault.", "Layanan, folder-foldernya, dan sensornya, dengan perbaikan untuk setiap gangguan."],
] as const

/** What the command line does today beyond the first five commands, each with the command to try. */
export const TODAY = [
  ["zoyya", "Alone, it opens a short menu for a person.", "Tanpa argumen, perintah ini membuka menu singkat untuk manusia."],
  [
    "zoyya connection show",
    "One connection with its program, its parents and the SHA-256 of its file.",
    "Satu sambungan dengan programnya, induknya, dan SHA-256 dari file-nya.",
  ],
  [
    "zoyya audit list",
    "The record of every change, every answer of the person check and the reads by AI agents.",
    "Catatan setiap perubahan, setiap jawaban pemeriksaan manusia, dan pembacaan oleh agen AI.",
  ],
  ["zoyya audit check", "Walks the hash chain of the audit and names the first row that does not fit.", "Menelusuri rantai hash audit dan menyebut baris pertama yang tidak cocok."],
  [
    "zoyya config set retention",
    "How long the log keeps connections: 30 days by default. zoyyad prunes at start and every 5 minutes, and keeps the log under 1 GiB.",
    "Berapa lama log menyimpan sambungan: bawaannya 30 hari. zoyyad memangkas saat mulai dan setiap 5 menit, dan menjaga log di bawah 1 GiB.",
  ],
  [
    "zoyya config show",
    "Every setting and its value. A setting that Zoyya does not apply yet is marked not in force, and config set refuses it, so nothing is stored that does nothing.",
    "Setiap pengaturan dan nilainya. Pengaturan yang belum diterapkan Zoyya ditandai tidak berlaku, dan config set menolaknya, sehingga tidak ada yang disimpan tanpa fungsi.",
  ],
  [
    "sudo zoyya rule create --program /usr/bin/curl --host tracker.example --action deny",
    "Adds a rule and prints the command that removes it again. rule edit and rule remove print their undo the same way.",
    "Menambahkan aturan dan mencetak perintah yang menghapusnya lagi. rule edit dan rule remove mencetak pembatalannya dengan cara yang sama.",
  ],
  ["zoyya rule list", "The rules in the order in which they win.", "Aturan, dari yang menang lebih dulu."],
  [
    "zoyya rule check",
    "What can be tidied in the rules in force, such as a rule whose end time passed.",
    "Yang bisa dirapikan dalam aturan yang berlaku, misalnya aturan yang waktu berakhirnya sudah lewat.",
  ],
  [
    "sudo zoyya config set mode silent-deny",
    "Blocks what no rule allows. block-all blocks everything but DNS and localhost, and goes back to the mode before after 60 seconds unless the same command confirms it.",
    "Memblokir yang tidak diizinkan aturan mana pun. block-all memblokir semuanya kecuali DNS dan localhost, dan kembali ke mode sebelumnya setelah 60 detik kecuali perintah yang sama mengonfirmasinya.",
  ],
  ["zoyya export rules-backup.toml", "Writes your rules to a new file. It never writes over a file.", "Menulis aturan Anda ke file baru. Perintah ini tidak pernah menimpa file."],
  [
    "sudo zoyya import rules-backup.toml",
    "Adds the rules of a Zoyya file or rules exported from other firewalls. A rule Zoyya cannot hold as it was meant is skipped and named, never widened.",
    "Menambahkan aturan dari file Zoyya atau aturan yang diekspor dari firewall lain. Aturan yang tidak bisa dipegang Zoyya sesuai maksud aslinya dilewati dan disebut, tidak pernah diperluas.",
  ],
  [
    "sudo zoyya service stop",
    "Needs a person's yes: an admin's password through polkit, or a code typed at the terminal where polkit cannot ask. A caller with an AI agent above it is refused.",
    "Butuh persetujuan manusia: kata sandi admin lewat polkit, atau kode yang diketik di terminal bila polkit tidak bisa bertanya. Pemanggil dengan agen AI di atasnya ditolak.",
  ],
] as const

/** Exit codes and the error codes the page names for each, checked against the command line's catalog. */
export const EXIT_ROWS = [
  [0, "Done", "Selesai", []],
  [1, "A local failure", "Kegagalan lokal", ["NOT_BUILT"]],
  [2, "Usage, invalid, unsupported", "Penggunaan salah, tidak valid, tidak didukung", ["USAGE", "RULE_INVALID", "AUDIT_INVALID", "PLATFORM_UNSUPPORTED"]],
  [3, "Not found", "Tidak ditemukan", ["RULE_NOT_FOUND", "SENSOR_MISSING", "CONNECTION_NOT_FOUND"]],
  [4, "Unreachable", "Tidak terjangkau", ["SERVICE_UNREACHABLE"]],
  [5, "Denied, failed", "Ditolak, gagal", ["SERVICE_DENIED", "LOG_FAILED"]],
  [6, "An approval is needed", "Perlu persetujuan", ["NEEDS_PERSON", "ADMIN_REQUIRED"]],
  [7, "Timeout", "Waktu habis", ["ROLLBACK_TIMEOUT"]],
  [8, "Conflict", "Konflik", ["RULE_CHANGED", "RULE_EXISTS"]],
] as const

export function DocsPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <>
      <section className="page-hero" data-enter="">
        <div className="wrap ph-grid">
          <div className="ph-copy hero-text">
            <h1 className="t-display">{DOCS_HEADLINE[lang]}</h1>
            <p className="t-lead enter">
              {t("Ask any level of Zoyya for its next words with --help. These pages hold the rest.", "Tanyakan kata berikutnya di tingkat mana pun di Zoyya dengan --help. Halaman ini memuat sisanya.")}
            </p>
            <div className="actions enter">
              <Btn href="#first" icon="play" kind="primary">
                {t("Start with five commands", "Mulai dengan lima perintah")}
              </Btn>
              <Btn href={README_URL} icon="book-open" kind="secondary">
                {t("Read the README", "Baca README")}
              </Btn>
            </div>
          </div>
          <div className="ph-art enter-art">
            <Art
              name="docs"
              label={t(
                "A stack of rule sheets beside a laptop with the Zoyya command line open.",
                "Tumpukan lembar aturan di samping laptop yang membuka command line Zoyya.",
              )}
            />
          </div>
        </div>
      </section>

      <section className="sec" id="find">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("Guides and the command reference", "Panduan dan referensi perintah")}</h2>
            <p className="t-lead">
              {t(
                "Short guides for a first install, and a page for every command, flag and error code, made from the command line's own catalogue.",
                "Panduan singkat untuk pemasangan pertama, dan satu halaman untuk setiap perintah, flag, dan kode error, dibuat dari katalog command line itu sendiri.",
              )}
            </p>
          </div>
          <div className="sec-body docs-find">
            <Search lang={lang} />
            <ul className="docs-find-links">
              {[...GUIDE_PAGES, COMMANDS_PAGE, ERRORS_PAGE].map((page: DocPage) => (
                <li key={page.slug}>
                  <a className="card" href={docPath(lang, restOf(page))}>
                    <I name={page.kind === "guide" ? "book-open" : page.kind === "errors" ? "circle-alert" : "terminal"} size={20} />
                    <b>{page.title[lang]}</b>
                    <span className="t-small">{page.description[lang]}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="sec" id="first">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("The first five Zoyya commands", "Lima perintah pertama Zoyya")}</h2>
            <p className="t-lead">{t("In the order zoyya --help gives them.", "Dalam urutan yang diberikan zoyya --help.")}</p>
          </div>
          <ol className="steps sec-body">
            {FIRST_STEPS.map(([command, en, id], index) => {
              const ready = isBuilt(commandOf(command) ?? "")
              return (
                <li className="card step" key={command} data-soon-block={ready ? undefined : ""}>
                  <span className="n">{index + 1}</span>
                  <div>
                    <code data-cmd={commandOf(command)} data-state={ready ? "ready" : "soon"}>
                      {command}
                    </code>
                    <p className="t-small">{t(en, id)}</p>
                  </div>
                  {ready ? <Ready>{t("Available", "Tersedia")}</Ready> : <Soon lang={lang} />}
                </li>
              )
            })}
          </ol>
        </div>
      </section>

      <section className="sec sunken" id="today">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("What Zoyya does today", "Yang dilakukan Zoyya hari ini")}</h2>
            <p className="t-lead">{t("Beyond the first five commands.", "Selain lima perintah pertama.")}</p>
          </div>
          <ul className="steps today sec-body">
            {TODAY.map(([command, en, id]) => (
              <li className="card step" key={command}>
                <div>
                  <code data-cmd={commandOf(command)} data-state={commandOf(command) ? "ready" : undefined}>
                    {command}
                  </code>
                  <p className="t-small">
                    {t(en, id)}
                    {command === "sudo zoyya import rules-backup.toml" ? (
                      <>
                        {" "}
                        <a className="link" href={IMPORT_FORMATS_URL}>
                          {t("See the formats it reads", "Lihat format yang dibacanya")}
                        </a>
                      </>
                    ) : null}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="sec" id="rules">
        <div className="wrap grid docs-split">
          <div className="docs-copy">
            <h2 className="t-h2">{t("The Zoyya rule file", "File aturan Zoyya")}</h2>
            <div className="badges">
              <Ready>{t("Available", "Tersedia")}</Ready>
            </div>
            <p className="t-lead">
              {t(
                "/etc/zoyya/rules.toml holds a mode and a list of rules. Each rule names what it matches and one action.",
                "/etc/zoyya/rules.toml memuat satu mode dan daftar aturan. Setiap aturan menyebut apa yang dicocokkannya dan satu tindakan.",
              )}
            </p>
            <ul className="list-check">
              <li>
                <I name="check" size={16} />
                {t("Match on program, via, owner, direction, host, ip, port and protocol", "Cocokkan pada program, via, owner, direction, host, ip, port, dan protocol")}
              </li>
              <li>
                <I name="check" size={16} />
                {t("One action: allow, deny, ask, hide or notify", "Satu tindakan: allow, deny, ask, hide, atau notify")}
              </li>
              <li>
                <I name="check" size={16} />
                {t("expires and note when you want them; profiles: Coming soon", "expires dan note bila Anda membutuhkannya; profil: Segera hadir")}
              </li>
            </ul>
            <p className="t-small ask-note">
              {t(
                "An ask rule holds its connections back like a deny. The ask mode, which asks you, is Coming soon; until then silent-allow stays in force.",
                "Aturan ask menahan sambungannya seperti deny. Mode ask, yang bertanya kepada Anda, segera hadir; sampai saat itu silent-allow tetap berlaku.",
              )}
            </p>
          </div>
          <div className="docs-vis">
            <Win lang={lang} icon="terminal" name="zoyya config set mode" copy="mode-cmd">
              <pre>
                <span className="p">$</span> <span id="mode-cmd">zoyya config set mode</span>
                {"\n"}
                <span data-output="zoyya config set mode">{OUTPUT["zoyya config set mode"]}</span>
              </pre>
            </Win>
          </div>
        </div>
      </section>

      <section className="sec sunken" id="agents">
        <div className="wrap grid docs-split">
          <div className="docs-copy">
            <h2 className="t-h2">{t("Zoyya for AI agents", "Zoyya untuk agen AI")}</h2>
            <p className="t-lead">
              {t(
                "Piped, every command prints one JSON envelope. Each error code has one meaning and one exit code.",
                "Saat disalurkan, setiap perintah mencetak satu amplop JSON. Setiap kode kesalahan punya satu makna dan satu kode keluar.",
              )}
            </p>
            <div className="agent-logos">
              {(
                [
                  ["claude-code", "Claude Code"],
                  ["codex", "Codex"],
                  ["cursor", "Cursor"],
                  ["gemini", "Gemini CLI"],
                  ["mcp", "Model Context Protocol"],
                ] as const
              ).map(([file, name]) => (
                <span className="logo-chip" key={file}>
                  <Brand name={file} title={name} size={30} />
                </span>
              ))}
            </div>
            <div className="badges">
              <Soon lang={lang} text={t(`Agent skill and MCP server: ${SOON.en}`, `Skill agen dan server MCP: ${SOON.id}`)} />
            </div>
          </div>
          <div className="docs-vis">
            <div className="codes" role="table" aria-label={t("Exit codes and error codes", "Kode keluar dan kode kesalahan")}>
              {EXIT_ROWS.map(([exit, en, id, codes]) => (
                <div className="code-row" role="row" key={exit}>
                  <b role="rowheader">{exit}</b>
                  <span role="cell">
                    {t(en, id)}
                    {codes.map((code) => (
                      <span key={code}>
                        {" "}
                        <code data-exit={exit}>{code}</code>
                      </span>
                    ))}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
