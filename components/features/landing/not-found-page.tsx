import { BrandMark } from "@/components/shared/brand-mark"
import { COPY, PATHS } from "@/lib/landing/copy"

import "@/components/features/landing/landing.css"

/**
 * Body of the 404 page (app/global-not-found.tsx). A path that matches no route has no
 * language to take from the request, so the page says it in both: English first (the
 * document's own language), Indonesian second, marked with lang="id". Plain anchors,
 * for the same reason as on the landing page.
 */
export function NotFoundPage() {
  return (
    <div className="kl">
      <header className="kl-header">
        <div className="kl-wrap kl-header__row">
          <a href={PATHS.en} className="kl-brand" aria-label={COPY.en.header.homeLabel}>
            <BrandMark size={24} />
            <span className="kl-brand__word">zoyya</span>
          </a>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="kl-main">
        <section className="kl-notice">
          <h1>{COPY.en.notFound.title}</h1>
          <p>{COPY.en.notFound.body}</p>
          <div className="kl-hero__ctas">
            <a href={PATHS.en} className="kl-btn kl-btn--primary">
              {COPY.en.notFound.home}
            </a>
          </div>
        </section>
        <section className="kl-notice" lang="id">
          <h2>{COPY.id.notFound.title}</h2>
          <p>{COPY.id.notFound.body}</p>
          <div className="kl-hero__ctas">
            <a href={PATHS.id} hrefLang="id" className="kl-btn kl-btn--outline">
              {COPY.id.notFound.home}
            </a>
          </div>
        </section>
      </main>
    </div>
  )
}
