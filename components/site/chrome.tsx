import { Button } from "@efolusi/meridian/forms/Button.js"
import type { ReactNode } from "react"
import { FlowReplay, MobileMenu, Moments, ThemeButton, TipDismiss } from "./controls"
import { I } from "./icon"
import { BrandMark } from "@/components/shared/brand-mark"
import { ISSUES_URL, LICENSE_URL, PLATFORM_PRIVACY_URL, PLATFORM_TERMS_URL, REPO_URL, SECURITY_URL } from "@/lib/addresses"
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
  ["security", "Security", "Keamanan"],
  ["docs", "Docs", "Dokumentasi"],
]

function NavLinks({ lang, page }: { lang: Lang; page: Page }) {
  const t = tr(lang)
  return (
    <>
      {NAV.map(([target, en, id]) => (
        <a key={target} href={pathOf(lang, target)} aria-current={target === page ? "page" : undefined}>
          {t(en, id)}
        </a>
      ))}
    </>
  )
}

/**
 * The same page in the other language, as efolusi.com's header does it: a plain link (Enter follows it), named
 * for the language it leads to. With `header` it is the globe button beside the theme; without, the menu row.
 */
function LangLink({ lang, page, alt, header = false }: { lang: Lang; page: Page; alt?: Alt; header?: boolean }) {
  const other = otherLang(lang)
  const href = alt ? alt[other] : pathOf(other, page)
  const name = other === "id" ? "Bahasa Indonesia" : "English"
  if (!header)
    return (
      <a href={href} hrefLang={other} lang={other}>
        {name}
      </a>
    )
  return (
    <a
      className="tool tool-lang hide-s"
      href={href}
      hrefLang={other}
      lang={other}
      aria-label={`${name} (${other.toUpperCase()})`}
      data-tip={name}
    >
      <I name="globe" size={20} />
      <span aria-hidden="true">{other.toUpperCase()}</span>
    </a>
  )
}

function Header({ lang, page, alt }: { lang: Lang; page: Page; alt?: Alt }) {
  const t = tr(lang)
  return (
    <header className="site-header nav">
      <div className="wrap bar">
        <a className="logo" href={pathOf(lang, "home")} aria-label={t("Zoyya home", "Beranda Zoyya")}>
          <BrandMark size={32} />
          <span>Zoyya</span>
        </a>
        <nav className="nav-links" aria-label={t("Main", "Utama")}>
          <NavLinks lang={lang} page={page} />
        </nav>
        <div className="head-actions">
          <TipDismiss />
          {/* the header tools in the order and form of Meridian's SiteHeaderTools (2.21.0): language, theme, GitHub, then
              the primary action; each boxed and 44 px, with its name as the tooltip on hover and on keyboard focus */}
          <div className="head-tools">
            <LangLink lang={lang} page={page} alt={alt} header />
            <ThemeButton toLight={t("Switch to light theme", "Ganti ke tema terang")} toDark={t("Switch to dark theme", "Ganti ke tema gelap")} />
            <a className="tool tool-icon hide-s" href={REPO_URL} aria-label={t("GitHub", "GitHub")} data-tip={t("GitHub", "GitHub")}>
              <I name="github" size={20} />
            </a>
            <Button href={pathOf(lang, "download")} variant="primary" size="lg" className="btn btn-primary tool-primary hide-s">
              <I name="download" size={16} />
              {t("Download", "Unduh")}
            </Button>
          </div>
          <MobileMenu label={t("Menu", "Menu")}>
            <nav aria-label={t("Main", "Utama")}>
              <NavLinks lang={lang} page={page} />
              <LangLink lang={lang} page={page} alt={alt} />
            </nav>
            <div className="mnav-actions">
              <Button href={pathOf(lang, "download")} variant="primary" className="btn btn-primary">
                <I name="download" size={18} />
                {t("Download", "Unduh")}
              </Button>
              <Button href={REPO_URL} variant="secondary" className="btn btn-secondary">
                <I name="github" size={18} />
                GitHub
              </Button>
            </div>
          </MobileMenu>
        </div>
      </div>
    </header>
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
                "Firewall per program dari baris perintah, untuk komputer Anda sendiri dan agen AI yang Anda jalankan di dalamnya.",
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
            <a href={ISSUES_URL}>{t("Issues", "Isu")}</a>
            <a href={LICENSE_URL}>{t("License", "Lisensi")}</a>
          </div>
        </div>
        <div className="foot-bottom">
          <span className="t-small">
            {t(
              `© 2026 ${LEGAL_ENTITY}. The command line is free software under AGPL-3.0, © ${CLI_HOLDER}. Product names and logos are trademarks of their owners.`,
              `© 2026 ${LEGAL_ENTITY}. Baris perintahnya perangkat lunak bebas di bawah AGPL-3.0, © ${CLI_HOLDER}. Nama dan logo produk adalah merek dagang pemiliknya.`,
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
      <main id="main">{children}</main>
      <Footer lang={lang} page={page} alt={alt} />
      {moments ? <Moments /> : null}
      {moments ? <FlowReplay /> : null}
    </>
  )
}
