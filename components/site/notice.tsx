"use client"

import { SiteHeader } from "@efolusi/meridian/marketing/SiteHeader.js"
import { useEffect } from "react"
import { BrandMark } from "@/components/shared/brand-mark"
import { pathOf, type Lang } from "@/lib/site/i18n"
import { NOTICE } from "@/lib/site/meta"

/** Meridian's SiteHeader with the brand only: the skip link, the logo home and the theme button. */
function Bar({ lang }: { lang: Lang }) {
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
      brandLabel={lang === "en" ? "Zoyya home" : "Beranda Zoyya"}
    />
  )
}

/**
 * The 404 of a path under /en or /id, in the language of the path (app/(en)/en/missing/page.tsx and
 * app/(id)/id/missing/page.tsx; the Worker answers such a path with it, lib/lang-route.ts). A plain anchor home.
 */
export function NotFoundPage({ lang }: { lang: Lang }) {
  const t = NOTICE[lang].notFound
  return (
    <>
      <Bar lang={lang} />
      <main id="main" tabIndex={-1}>
        <section className="notice">
          <div className="wrap">
            <h1 className="t-h2">{t.title}</h1>
            <p className="t-lead">{t.body}</p>
            <div className="actions">
              <a className="btn ef-btn btn-primary" href={pathOf(lang, "home")}>
                {t.home}
              </a>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}

/**
 * The 404 of a path under neither language (app/global-not-found.tsx). Such a path has no language to take,
 * so the page says it in both: English first (the document's own language), Indonesian second, marked with
 * lang="id". Plain anchors, so a click is a full page load.
 */
export function BothNotFoundPage() {
  const en = NOTICE.en.notFound
  const id = NOTICE.id.notFound
  return (
    <>
      <Bar lang="en" />
      <main id="main" tabIndex={-1}>
        <section className="notice">
          <div className="wrap">
            <h1 className="t-h2">{en.title}</h1>
            <p className="t-lead">{en.body}</p>
            <div className="actions">
              <a className="btn ef-btn btn-primary" href={pathOf("en", "home")}>
                {en.home}
              </a>
            </div>
          </div>
        </section>
        <section className="notice" lang="id">
          <div className="wrap">
            <h2 className="t-h2">{id.title}</h2>
            <p className="t-lead">{id.body}</p>
            <div className="actions">
              <a className="btn ef-btn btn-secondary" href={pathOf("id", "home")} hrefLang="id">
                {id.home}
              </a>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}

/**
 * What a visitor sees when a page of one language throws (app/(en)/error.tsx and app/(id)/error.tsx), in
 * the language of the page. The error goes to the console only: the site sends nothing anywhere.
 */
export function ErrorBody({ lang, error, reset }: { lang: Lang; error: Error & { digest?: string }; reset: () => void }) {
  const t = NOTICE[lang].errors
  useEffect(() => {
    console.error("[zoyya site] unhandled error:", error)
  }, [error])
  return (
    <>
      <Bar lang={lang} />
      <main id="main" tabIndex={-1}>
        <section className="notice">
          <div className="wrap">
            <h1 className="t-h2">{t.title}</h1>
            <p className="t-lead">{t.body}</p>
            <div className="actions">
              <button type="button" onClick={reset} className="btn ef-btn btn-primary">
                {t.retry}
              </button>
              <button type="button" onClick={() => window.location.reload()} className="btn ef-btn btn-secondary">
                {t.reload}
              </button>
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
