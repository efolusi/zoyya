import { SiteHeader } from "@efolusi/meridian/marketing/SiteHeader.js"
import type { ReactNode } from "react"
import { FlowReplay, Moments } from "./controls"
import { BrandMark } from "@/components/shared/brand-mark"
import { CHANGELOG_URL, CONTACT_EMAIL, ISSUES_URL, LICENSE_URL, PLATFORM_PRIVACY_URL, PLATFORM_TERMS_URL, RELEASES_URL, REPO_URL, SECURITY_URL } from "@/lib/addresses"
import { CLI_HOLDER, LEGAL_ENTITY } from "@/lib/legal"
import { otherLang, pathOf, type Lang, type Page } from "@/lib/site/i18n"
import { pageJsonLd, serialiseJsonLd } from "@/lib/seo/json-ld"

/** A text in the language of the page. Both languages are written side by side, so neither can be missing. */
export type T = (en: string, id: string) => string
export const tr =
  (lang: Lang): T =>
  (en, id) =>
    lang === "en" ? en : id

const NAV: readonly [Page, string, string][] = [
  ["home", "Product", "Produk"],
  ["pricing", "Pricing", "Harga"],
  ["compare", "Compare", "Perbandingan"],
  ["docs", "Docs", "Dokumentasi"],
]

/**
 * Meridian's SiteHeader: the brand, the four links, and the header tools as data (language, theme, GitHub,
 * Download), one order and size on every Efolusi site. At 859 px and below they move into its phone menu.
 * The language button leads to the same page in the other language, a plain link.
 */
function Header({ lang, page, alt }: { lang: Lang; page: Page; alt?: Alt }) {
  const t = tr(lang)
  const other = otherLang(lang)
  return (
    <SiteHeader
      lang={lang}
      brand={
        <>
          <BrandMark size={32} />
          <span>Zoyya</span>
        </>
      }
      brandHref={pathOf(lang, "home")}
      brandLabel={t("Zoyya home", "Beranda Zoyya")}
      links={NAV.map(([target, en, id]) => ({ label: t(en, id), href: pathOf(lang, target), current: target === page }))}
      tools={{
        language: { code: other, href: alt ? alt[other] : pathOf(other, page) },
        github: REPO_URL,
        primary: { label: t("Download", "Unduh"), href: pathOf(lang, "download") },
      }}
    />
  )
}

function Footer({ lang, page, alt }: { lang: Lang; page: Page; alt?: Alt }) {
  const t = tr(lang)
  const other = otherLang(lang)
  return (
    <footer className="site-footer closing">
      <div className="wrap">
        <div className="foot-top">
          <div className="foot-brand">
            <a className="logo" href={pathOf(lang, "home")} aria-label={t("Zoyya home", "Beranda Zoyya")}>
              <BrandMark size={32} />
              <span>Zoyya</span>
            </a>
            <p className="t-small">
              {t(
                "A per-program firewall from the command line, for your own computer and the AI agents you run on it.",
                "Firewall per program dari command line, untuk komputer Anda sendiri dan agen AI yang Anda jalankan di dalamnya.",
              )}
            </p>
          </div>
          <div className="foot-col">
            <b>{t("Product", "Produk")}</b>
            <a href={pathOf(lang, "home")}>{t("Overview", "Ringkasan")}</a>
            <a href={pathOf(lang, "pricing")}>{t("Pricing", "Harga")}</a>
            <a href={pathOf(lang, "compare")}>{t("Compare", "Perbandingan")}</a>
            <a href={pathOf(lang, "download")}>{t("Get Zoyya", "Dapatkan Zoyya")}</a>
          </div>
          <div className="foot-col">
            <b>{t("Trust", "Kepercayaan")}</b>
            <a href={pathOf(lang, "security")}>{t("Security", "Keamanan")}</a>
            <a href={pathOf(lang, "security", "limits")}>{t("Limits", "Batasan")}</a>
            <a href={SECURITY_URL}>{t("Report a flaw", "Laporkan celah")}</a>
          </div>
          <div className="foot-col">
            <b>{t("Docs", "Dokumentasi")}</b>
            <a href={pathOf(lang, "docs")}>{t("First steps", "Langkah pertama")}</a>
            <a href={pathOf(lang, "docs", "rules")}>{t("The rule file", "File aturan")}</a>
            <a href={pathOf(lang, "docs", "agents")}>{t("For AI agents", "Untuk agen AI")}</a>
          </div>
          <div className="foot-col">
            <b>{t("Source", "Kode sumber")}</b>
            <a href={REPO_URL}>{t("Zoyya on GitHub", "Zoyya di GitHub")}</a>
            <a href={RELEASES_URL}>{t("Releases", "Rilis")}</a>
            <a href={CHANGELOG_URL}>{t("Changelog", "Catatan perubahan")}</a>
            <a href={LICENSE_URL}>{t("License", "Lisensi")}</a>
          </div>
          <div className="foot-col" id="contact">
            <b>{t("Help", "Bantuan")}</b>
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            <a href={ISSUES_URL}>{t("Open an issue", "Buka issue")}</a>
          </div>
        </div>
        <div className="foot-bottom">
          <span className="t-small">
            {t(
              `© 2026 ${LEGAL_ENTITY}. The command line is free software under AGPL-3.0, © ${CLI_HOLDER}. Product names and logos are trademarks of their owners.`,
              `© 2026 ${LEGAL_ENTITY}. Command line-nya perangkat lunak bebas di bawah AGPL-3.0, © ${CLI_HOLDER}. Nama dan logo produk adalah merek dagang pemiliknya.`,
            )}
          </span>
          <nav className="foot-links" aria-label={t("Language and legal", "Bahasa dan hukum")}>
            <a href={PLATFORM_TERMS_URL[lang]}>{t("Terms", "Ketentuan")}</a>
            <a href={PLATFORM_PRIVACY_URL[lang]}>{t("Privacy", "Privasi")}</a>
            <a href={alt ? alt[other] : pathOf(other, page)} hrefLang={other} lang={other}>
              {other === "id" ? "Bahasa Indonesia" : "English"}
            </a>
          </nav>
        </div>
      </div>
    </footer>
  )
}

/** The paths of one page in both languages, for a page that is not one of the six (a page below /docs). */
type Alt = Record<Lang, string>

/**
 * Every page: the header, its main content, the footer. The home page also loads its two moments. A page
 * below /docs passes `page="docs"` (the menu marks Docs), its own paths in `alt` and its own `jsonLd`.
 */
export function SitePage({
  lang,
  page,
  children,
  moments = false,
  alt,
  jsonLd,
}: {
  lang: Lang
  page: Page
  children: ReactNode
  moments?: boolean
  alt?: Alt
  jsonLd?: unknown
}) {
  return (
    <>
      {/* The page's structured data (lib/seo/json-ld.ts), in the served HTML. A data block: no script runs. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serialiseJsonLd(jsonLd ?? pageJsonLd(lang, page)) }} />
      <Header lang={lang} page={page} alt={alt} />
      <main id="main" tabIndex={-1}>{children}</main>
      <Footer lang={lang} page={page} alt={alt} />
      {moments ? <Moments /> : null}
      {moments ? <FlowReplay /> : null}
    </>
  )
}
