"use client"

import { useEffect } from "react"
import { COPY, type Lang } from "@/lib/landing/copy"

import "@/components/features/landing/landing.css"

/**
 * What a visitor sees when a page of one language throws (app/(en)/error.tsx and
 * app/(id)/error.tsx). It keeps the header-less look of the 404, in the language of
 * the page. The error goes to the console only: the site sends nothing anywhere.
 */
export function ErrorBody({ lang, error, reset }: { lang: Lang; error: Error & { digest?: string }; reset: () => void }) {
  const t = COPY[lang].errors
  useEffect(() => {
    console.error("[zoyya site] unhandled error:", error)
  }, [error])

  return (
    <div className="kl">
      <main id="main" tabIndex={-1} className="kl-main">
        <section className="kl-notice">
          <h1>{t.title}</h1>
          <p>{t.body}</p>
          <div className="kl-hero__ctas">
            <button type="button" onClick={reset} className="kl-btn kl-btn--primary">
              {t.retry}
            </button>
            <button type="button" onClick={() => window.location.reload()} className="kl-btn kl-btn--outline">
              {t.reload}
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}
