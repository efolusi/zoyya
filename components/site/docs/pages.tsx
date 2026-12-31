import type { ReactNode } from "react"
import { SitePage, tr } from "../chrome"
import { I } from "../icon"
import { AttestNote, Ready, SOON, Soon, Win } from "../parts"
import { DocsSearch, type SearchItem } from "./search"
import { CONTACT_EMAIL, ISSUES_URL } from "@/lib/addresses"
import { ERROR_HELP } from "@/lib/docs/errors"
import { GUIDES, type Block } from "@/lib/docs/guides"
import {
  ADMIN_NOTE,
  APPROVAL,
  COMMANDS_PAGE,
  DOC_PAGES,
  ERRORS_PAGE,
  GUIDE_PAGES,
  REF,
  TIER,
  commandBySlug,
  commandGroups,
  docPath,
  guideBySlug,
  restOf,
  type Command,
  type DocPage,
} from "@/lib/docs/site"
import { docPageJsonLd } from "@/lib/seo/json-ld"
import { pathOf, type Lang } from "@/lib/site/i18n"

/**
 * The pages below /docs. A command page and the error index are made only from lib/docs/reference.json (the
 * catalogue of the command line), the guides from lib/docs/guides.ts. Every page has the same frame: a
 * breadcrumb, a side list of the guides and the reference, and the article.
 */

const GROUP_OF: Record<DocPage["kind"], Record<Lang, string>> = {
  guide: { en: "Guide", id: "Panduan" },
  commands: { en: "Reference", id: "Referensi" },
  command: { en: "Command", id: "Perintah" },
  errors: { en: "Reference", id: "Referensi" },
}

/** One entry per docs page, for the search, in the language of the page. */
export function searchItems(lang: Lang): SearchItem[] {
  return DOC_PAGES.map((page) => ({ title: page.title[lang], description: page.description[lang], path: docPath(lang, restOf(page)), group: GROUP_OF[page.kind][lang] }))
}

export function Search({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <DocsSearch
      items={searchItems(lang)}
      label={t("Search the docs", "Cari di dokumentasi")}
      placeholder={t("rule create, block-all, NEEDS_PERSON", "rule create, block-all, NEEDS_PERSON")}
      none={t("No page fits. Try one word, such as rule.", "Tidak ada halaman yang cocok. Coba satu kata, misalnya rule.")}
      count={t("{n} pages fit.", "{n} halaman cocok.")}
    />
  )
}

/** A block of commands with a copy button that copies exactly these lines. */
export function CmdBlock({ lang, lines, id, soon = false }: { lang: Lang; lines: string[]; id: string; soon?: boolean }) {
  return (
    <Win lang={lang} icon="terminal" name="Terminal" copy={id} className="docs-cmd" soon={soon}>
      <pre tabIndex={0} aria-label={lang === "en" ? "Commands" : "Perintah"}>
        <code id={id}>{lines.join("\n")}</code>
      </pre>
    </Win>
  )
}

function SideList({ lang, current }: { lang: Lang; current: string }) {
  const t = tr(lang)
  const link = (page: DocPage) => {
    const href = docPath(lang, restOf(page))
    return (
      <li key={href}>
        <a href={href} aria-current={href === current ? "page" : undefined}>
          {page.title[lang]}
        </a>
      </li>
    )
  }
  return (
    <nav className="docs-side" aria-label={t("Docs", "Dokumentasi")}>
      <b>{t("Guides", "Panduan")}</b>
      <ul>{GUIDE_PAGES.map(link)}</ul>
      <b>{t("Reference", "Referensi")}</b>
      <ul>{[COMMANDS_PAGE, ERRORS_PAGE].map(link)}</ul>
    </nav>
  )
}

/** The frame of a page below /docs, inside the site's header and footer. */
export function DocsFrame({ lang, page, children }: { lang: Lang; page: DocPage; children: ReactNode }) {
  const t = tr(lang)
  const rest = restOf(page)
  const here = docPath(lang, rest)
  return (
    <SitePage lang={lang} page="docs" alt={{ en: docPath("en", rest), id: docPath("id", rest) }} jsonLd={docPageJsonLd(lang, page)}>
      <div className="wrap docs-layout">
        <SideList lang={lang} current={here} />
        <article className="docs-article">
          <nav className="docs-crumbs" aria-label={t("Breadcrumb", "Jejak navigasi")}>
            <ol>
              <li>
                <a href={pathOf(lang, "home")}>Zoyya</a>
              </li>
              <li>
                <a href={pathOf(lang, "docs")}>{t("Docs", "Dokumentasi")}</a>
              </li>
              <li aria-current="page">{page.title[lang]}</li>
            </ol>
          </nav>
          {children}
        </article>
      </div>
    </SitePage>
  )
}

/** The mark of a flag the command line answers NOT_BUILT for: the whole flag, or only the values named. */
function FlagSoon({ lang, values }: { lang: Lang; values: string }) {
  return (
    <span className="flag-soon">
      <Soon lang={lang} text={values ? `${values}: ${SOON[lang]}` : undefined} />
    </span>
  )
}

function FlagTable({ lang, flags, caption }: { lang: Lang; flags: Command["flags"]; caption: string }) {
  const t = tr(lang)
  return (
    <div className="table-scroll docs-table docs-flags" tabIndex={0} role="region" aria-label={caption}>
      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader">{t("Flag", "Flag")}</th>
            <th scope="col" role="columnheader">{t("Value", "Nilai")}</th>
            <th scope="col" role="columnheader">{t("What it does", "Fungsinya")}</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {flags.map((f) => (
            <tr key={f.name} role="row">
              <th scope="row" role="rowheader">
                <code>
                  --{f.name}
                  {f.shorthand ? `, -${f.shorthand}` : ""}
                </code>
              </th>
              <td role="cell">
                <code>{f.type}</code>
              </td>
              <td role="cell">
                {f.usage[lang]}
                {"note" in f && f.note !== undefined ? <span className="flag-note">{f.note[lang]}</span> : null}
                {"soon" in f && f.soon !== undefined ? <FlagSoon lang={lang} values={f.soon} /> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function CommandPage({ lang, slug }: { lang: Lang; slug: string }) {
  const t = tr(lang)
  const c = commandBySlug(slug)
  if (!c) throw new Error(`no command ${slug} in the catalogue`)
  const page = DOC_PAGES.find((p) => p.kind === "command" && p.slug === slug) as DocPage
  const group = commandGroups().find((g) => g.group === c.group)?.commands ?? []
  return (
    <DocsFrame lang={lang} page={page}>
      <header className="docs-head">
        <h1 className="docs-title">
          <code>{c.path}</code> {c.soon ? <Soon lang={lang} /> : <Ready>{t("Available", "Tersedia")}</Ready>}
        </h1>
        <p className="t-lead">{c.short[lang]}.</p>
      </header>

      <section aria-labelledby="usage" data-soon-block={c.soon ? "" : undefined}>
        <h2 className="t-h3" id="usage">
          {t("Usage", "Cara pakai")}
        </h2>
        <CmdBlock lang={lang} lines={[c.usage]} id="usage-line" soon={c.soon} />
        <ul className="docs-facts">
          <li>
            <I name="shield-check" size={16} />
            {TIER[c.tier][lang]}
          </li>
          {c.admin ? (
            <li>
              <I name="lock" size={16} />
              {ADMIN_NOTE[lang]}
            </li>
          ) : null}
          {c.confirm.map((x, i) => (
            <li key={i}>
              <I name="user" size={16} />
              {APPROVAL[x.tier]?.[lang]} {x.when[lang]}.
            </li>
          ))}
        </ul>
      </section>

      {c.examples.length ? (
        <section aria-labelledby="examples" data-soon-block={c.soon ? "" : undefined}>
          <h2 className="t-h3" id="examples">
            {t("Examples", "Contoh")}
          </h2>
          <CmdBlock lang={lang} lines={c.examples} id="examples-lines" soon={c.soon} />
        </section>
      ) : null}

      <section aria-labelledby="flags">
        <h2 className="t-h3" id="flags">
          {t("Flags", "Flag")}
        </h2>
        {c.flags.length ? (
          <FlagTable lang={lang} flags={c.flags} caption={t(`Flags of ${c.path}`, `Flag ${c.path}`)} />
        ) : (
          <p>{t("This command has no flags of its own.", "Perintah ini tidak punya flag sendiri.")}</p>
        )}
        <p className="t-small">
          {t("Every command also takes the global flags: ", "Setiap perintah juga menerima flag global: ")}
          {REF.globalFlags.map((f, i) => (
            <span key={f.name}>
              {i ? ", " : ""}
              <code>--{f.name}</code>
            </span>
          ))}
          . <a href={docPath(lang, "commands#global-flags")}>{t("What the global flags do", "Fungsi flag global")}</a>
        </p>
      </section>

      <section aria-labelledby="output">
        <h2 className="t-h3" id="output">
          {t("Output", "Keluaran")}
        </h2>
        <p>
          {t(
            "At a terminal it prints plain text. Piped, or with -o json, it prints one JSON envelope: ok, command, data, error and meta.",
            "Di terminal, perintah ini mencetak teks biasa. Saat disalurkan, atau dengan -o json, perintah ini mencetak satu amplop JSON: ok, command, data, error, dan meta.",
          )}{" "}
          <a href={docPath(lang, "commands#envelope")}>{t("The fields of the envelope", "Kolom-kolom amplop")}</a>
        </p>
      </section>

      <section aria-labelledby="errors">
        <h2 className="t-h3" id="errors">
          {t("Errors", "Error")}
        </h2>
        <p>{t("The error codes its catalogue entry points to:", "Kode error yang ditunjuk entri katalognya:")}</p>
        <ul className="docs-codes">
          {c.errors.map((code) => (
            <li key={code}>
              <a href={docPath(lang, `errors#${code}`)}>
                <code>{code}</code>
              </a>{" "}
              {ERROR_HELP[code][lang].means}
            </li>
          ))}
        </ul>
        <p className="t-small">
          <a href={docPath(lang, "errors")}>{t("Every error code", "Semua kode error")}</a>
        </p>
      </section>

      {group.length > 1 ? (
        <section aria-labelledby="related">
          <h2 className="t-h3" id="related">
            {t(`Other ${c.group} commands`, `Perintah ${c.group} lainnya`)}
          </h2>
          <ul className="docs-links">
            {group
              .filter((o) => o.slug !== c.slug)
              .map((o) => (
                <li key={o.slug}>
                  <a href={docPath(lang, `commands/${o.slug}`)}>
                    <code>{o.path}</code>
                  </a>
                  {o.soon ? <Soon lang={lang} /> : null}
                </li>
              ))}
          </ul>
        </section>
      ) : null}
    </DocsFrame>
  )
}

export function CommandsIndexPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <DocsFrame lang={lang} page={COMMANDS_PAGE}>
      <header className="docs-head">
        <h1 className="docs-title">{COMMANDS_PAGE.title[lang]}</h1>
        <p className="t-lead">
          {t(
            `Made from the catalogue that zoyya schema -o json prints at ${REF.release}. A command marked Coming soon is in the catalogue but not built yet.`,
            `Dibuat dari katalog yang dicetak zoyya schema -o json pada ${REF.release}. Perintah bertanda Segera hadir ada di katalog, tetapi belum dibangun.`,
          )}
        </p>
      </header>
      <Search lang={lang} />
      {commandGroups().map(({ group, commands }) => (
        <section key={group} aria-labelledby={`group-${group}`}>
          <h2 className="t-h3" id={`group-${group}`}>
            <code>zoyya {group}</code>
          </h2>
          <ul className="docs-index">
            {commands.map((c) => (
              <li key={c.slug}>
                <a href={docPath(lang, `commands/${c.slug}`)}>
                  <code>{c.path}</code>
                </a>
                <span>{c.short[lang]}</span>
                {c.soon ? <Soon lang={lang} /> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section aria-labelledby="global-flags">
        <h2 className="t-h3" id="global-flags">
          {t("Global flags", "Flag global")}
        </h2>
        <FlagTable lang={lang} flags={REF.globalFlags} caption={t("Global flags", "Flag global")} />
      </section>
      <section aria-labelledby="envelope">
        <h2 className="t-h3" id="envelope">
          {t("The JSON envelope", "Amplop JSON")}
        </h2>
        <p>{t(`Every command prints this envelope with -o json. Contract version ${REF.contract}.`, `Setiap perintah mencetak amplop ini dengan -o json. Versi kontrak ${REF.contract}.`)}</p>
        <div className="table-scroll docs-table" tabIndex={0} role="region" aria-label={t("Fields of the JSON envelope", "Kolom amplop JSON")}>
          <table>
            <thead>
              <tr>
                <th scope="col">{t("Field", "Kolom")}</th>
                <th scope="col">{t("Meaning", "Arti")}</th>
              </tr>
            </thead>
            <tbody>
              {REF.envelope.map((e) => (
                <tr key={e.key}>
                  <th scope="row">
                    <code>{e.key}</code>
                  </th>
                  <td>{e.meaning[lang]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </DocsFrame>
  )
}

export function ErrorsPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <DocsFrame lang={lang} page={ERRORS_PAGE}>
      <header className="docs-head">
        <h1 className="docs-title">{ERRORS_PAGE.title[lang]}</h1>
        <p className="t-lead">
          {t(
            "A failed command prints an error code and exits with its exit code. A script can branch on either.",
            "Perintah yang gagal mencetak kode error dan keluar dengan kode keluarnya. Skrip bisa bercabang berdasarkan salah satunya.",
          )}
        </p>
      </header>
      {REF.exits.map((exit) => {
        const codes = REF.errors.filter((e) => e.exit === exit.code)
        return (
          <section key={exit.code} aria-labelledby={`exit-${exit.code}`}>
            <h2 className="t-h3" id={`exit-${exit.code}`}>
              {t(`Exit ${exit.code}`, `Keluar ${exit.code}`)}: {exit.meaning[lang]}
            </h2>
            {codes.length ? (
              <dl className="docs-errors">
                {codes.map((e) => (
                  <div key={e.code} id={e.code}>
                    <dt>
                      <code>{e.code}</code>
                    </dt>
                    <dd>
                      {ERROR_HELP[e.code][lang].means} <b>{t("What to do:", "Yang perlu dilakukan:")}</b> {ERROR_HELP[e.code][lang].fix}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p>{t("No error code: the command worked.", "Tanpa kode error: perintahnya berhasil.")}</p>
            )}
          </section>
        )
      })}
    </DocsFrame>
  )
}

function GuideBlock({ lang, block, n }: { lang: Lang; block: Block; n: number }) {
  if (block.kind === "h")
    return (
      <h2 className="t-h3" id={block.id}>
        {block.text[lang]}
      </h2>
    )
  if (block.kind === "p") return <p>{block.text[lang]}</p>
  if (block.kind === "list")
    return (
      <ul className="docs-list">
        {block.items.map((item) => (
          <li key={item.en}>{item[lang]}</li>
        ))}
      </ul>
    )
  if (block.kind === "out")
    return (
      <Win lang={lang} icon="file-text" name={tr(lang)("Output", "Keluaran")} className="docs-cmd docs-out">
        <pre tabIndex={0} aria-label={tr(lang)("Output", "Keluaran")} data-output-source={block.source}>{block.lines.join("\n")}</pre>
      </Win>
    )
  if (block.kind === "attest") return <AttestNote lang={lang} />
  if (block.kind === "help")
    return lang === "en" ? (
      <p>
        <a href={ISSUES_URL}>Open an issue on GitHub</a> with the output of zoyya doctor, or write to{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    ) : (
      <p>
        <a href={ISSUES_URL}>Buka issue di GitHub</a> dengan keluaran zoyya doctor, atau kirim email ke{" "}
        <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    )
  return <CmdBlock lang={lang} lines={block.lines} id={`cmd-${n}`} />
}

export function GuidePage({ lang, slug }: { lang: Lang; slug: string }) {
  const t = tr(lang)
  const guide = guideBySlug(slug)
  if (!guide) throw new Error(`no guide ${slug}`)
  const page = GUIDE_PAGES.find((p) => p.slug === slug) as DocPage
  const at = GUIDES.indexOf(guide)
  const next = GUIDES[at + 1]
  return (
    <DocsFrame lang={lang} page={page}>
      <header className="docs-head">
        <h1 className="docs-title">{guide.title[lang]}</h1>
      </header>
      {guide.blocks.map((block, n) => (
        <GuideBlock key={n} lang={lang} block={block} n={n} />
      ))}
      {next ? (
        <p className="docs-next">
          <a href={docPath(lang, `guides/${next.slug}`)}>
            {t("Next guide", "Panduan berikutnya")}: {next.title[lang]}
          </a>
        </p>
      ) : null}
    </DocsFrame>
  )
}
