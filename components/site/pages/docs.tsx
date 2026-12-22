import { Art } from "../art"
import { tr } from "../chrome"
import { I } from "../icon"
import { Brand, Btn, Ready, SOON, Soon, Win } from "../parts"
import type { Lang } from "@/lib/site/i18n"
import { commandOf, isBuilt, OUTPUT } from "@/lib/cli/table"
import { README_URL } from "@/lib/addresses"

/** The five commands of the first use, in the order `zoyya --help` gives them, with what each does. */
export const FIRST_STEPS = [
  ["zoyya service install", "Install the service and its sensor.", "Memasang layanan dan sensornya."],
  [
    "zoyya status",
    "The mode, the profile, the rules in force, the log and who zoyyad takes you for.",
    "Mode, profil, aturan yang berlaku, log, dan siapa Anda menurut zoyyad.",
  ],
  ["zoyya connection list --follow", "The connections zoyya has seen, live.", "Sambungan yang dilihat zoyya, secara langsung."],
  ["zoyya config set mode", "With no value it prints the four modes; with one, it sets it.", "Tanpa nilai, perintah ini mencetak empat mode; dengan nilai, perintah ini menyetelnya."],
  ["zoyya rule create", "A rule for a program, a host or a port.", "Aturan untuk program, host, atau port."],
] as const

/** Exit codes and the error codes the page names for each, checked against the command line's catalog. */
export const EXIT_ROWS = [
  [0, "Done", "Selesai", []],
  [1, "A local failure", "Kegagalan lokal", ["NOT_BUILT"]],
  [2, "Usage, invalid, unsupported", "Penggunaan salah, tidak valid, tidak didukung", ["USAGE", "RULE_INVALID"]],
  [3, "Not found", "Tidak ditemukan", ["RULE_NOT_FOUND", "SENSOR_MISSING"]],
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
            <h1 className="t-display enter">{t("zoyya docs, from the first command on", "Dokumentasi zoyya, dari perintah pertama")}</h1>
            <p className="t-lead enter">
              {t("Ask any level of zoyya for its next words with --help. These pages hold the rest.", "Tanyakan kata berikutnya di tingkat mana pun di zoyya dengan --help. Halaman ini memuat sisanya.")}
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
                "A stack of rule sheets beside a laptop with the zoyya command line open.",
                "Tumpukan lembar aturan di samping laptop yang membuka baris perintah zoyya.",
              )}
            />
          </div>
        </div>
      </section>

      <section className="sec" id="first">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("The first five zoyya commands", "Lima perintah pertama zoyya")}</h2>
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

      <section className="sec sunken" id="rules">
        <div className="wrap grid docs-split">
          <div className="docs-copy">
            <h2 className="t-h2">{t("The zoyya rule file", "Berkas aturan zoyya")}</h2>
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
                {t("expires, profile and note when you want them", "expires, profile, dan note bila Anda membutuhkannya")}
              </li>
            </ul>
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

      <section className="sec" id="agents">
        <div className="wrap grid docs-split">
          <div className="docs-copy">
            <h2 className="t-h2">{t("zoyya for AI agents", "zoyya untuk agen AI")}</h2>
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
