"use client"

import { useEffect } from "react"
import { BrandMark } from "@/components/shared/brand-mark"
import { pathOf, type Lang } from "@/lib/site/i18n"
import { NOTICE } from "@/lib/site/meta"

function Bar({ lang }: { lang: Lang }) {
  return (
    <header className="site-header">
      <div className="wrap bar">
        <a className="logo" href={pathOf(lang, "home")} aria-label={lang === "en" ? "zoyya home" : "Beranda zoyya"}>
          <BrandMark size={32} />
          <span>zoyya</span>
        </a>
      </div>
    </header>
  )
}

/**
 * The 404 (app/global-not-found.tsx). A path that matches no route has no language to take from the
 * request, so the page says it in both: English first (the document's own language), Indonesian second,
 * marked with lang="id". Plain anchors, so a click is a full page load.
 */
export function NotFoundPage() {
  const en = NOTICE.en.notFound
  const id = NOTICE.id.notFound
  return (
    <div className="zy">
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
    </div>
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
    <div className="zy">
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
    </div>
  )
}
