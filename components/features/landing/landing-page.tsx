import type { ReactNode } from "react"
import { BrandMark } from "@/components/shared/brand-mark"
import { LandingThemeToggle } from "@/components/features/landing/landing-theme-toggle"
import { Inline, Session } from "@/components/features/landing/words"
import { LEGAL_ENTITY } from "@/lib/legal"
import { COPY, PATHS, SESSION, type Lang } from "@/lib/landing/copy"
import { REPO_URL } from "@/lib/addresses"

import "./landing.css"

/**
 * Public landing page, shown at "/" (English) and "/id" (Indonesian).
 *
 * Reading this as: product landing for a command-line firewall that is only a design and a project
 * skeleton, for developers and the people who run AI agents, in the family language of the Efolusi
 * flagship page (Meridian), dial ENERGY 1 / RHYTHM 3 / MOTION 1. Calm because the product is a
 * security tool and an overstated claim is the worst thing it could make; the rhythm changes from
 * section to section because each says a different kind of thing (a real terminal run, a ledger of
 * what exists and what does not, a plan, limits, questions).
 *
 * POSITIONING: the one real product surface today is the public repository, built and run in a
 * terminal, so that run is the hero's visual (SESSION in lib/landing/copy.ts, every word of it read
 * from the repository by test/cli-source.test.ts). Everything else is the plan, said in the plan
 * form, and a section of its own says what the firewall will not do. The page has no install line,
 * no date, no price, no sign-in, no waitlist and no form, because none exists.
 * IDENTITY MOTIF: a solid rule for what exists, a dashed rule for what is only planned.
 *
 * Links on this page are plain anchors, not next/link, on purpose: "/" and "/id"
 * have different root layouts (app/(en), app/(id)), each with its own `<html
 * lang>`, so a click between them has to be a full page load.
 */

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="kl-flink" href={href}>
      {children}
    </a>
  )
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

export function LandingPage({ lang }: { lang: Lang }) {
  const c = COPY[lang]
  const other = c.header.otherLanguage

  return (
    <div className="kl">
      <header className="kl-header">
        <div className="kl-wrap kl-header__row">
          <a href={PATHS[lang]} className="kl-brand" aria-label={c.header.homeLabel}>
            <BrandMark size={24} />
            <span className="kl-brand__word">zoyya</span>
          </a>
          <nav className="kl-nav" aria-label={c.header.navLabel}>
            <a href="#today">{c.header.nav.today}</a>
            <a href="#plan">{c.header.nav.plan}</a>
            <a href="#limits">{c.header.nav.limits}</a>
            <a href="#faq">{c.header.nav.faq}</a>
          </nav>
          <div className="kl-actions">
            <a href={PATHS[other.lang]} hrefLang={other.lang} lang={other.lang} className="kl-lang">
              {other.label}
            </a>
            <LandingThemeToggle labelToLight={c.header.themeToLight} labelToDark={c.header.themeToDark} />
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="kl-main">
        <section className="kl-hero">
          <div className="kl-wrap">
            <h1>
              {c.hero.before}
              <span className="kl-italic">{c.hero.accent}</span>
              {c.hero.after}
            </h1>
            <p className="kl-hero__sub">{c.hero.sub}</p>
            <div className="kl-hero__ctas">
              <a href={REPO_URL} className="kl-btn kl-btn--primary kl-btn--arrow">
                {c.hero.follow}
                <span className="kl-btn__arrow" aria-hidden="true">
                  <ArrowIcon />
                </span>
              </a>
              <a href="#today" className="kl-btn kl-btn--outline">
                {c.hero.today}
              </a>
            </div>
            <div className="kl-sample">
              <Session lines={SESSION} label={c.hero.sessionLabel} />
              <p className="kl-note kl-note--left">{c.hero.sessionNote}</p>
            </div>
          </div>
        </section>

        <section id="today" className="kl-sec kl-sec--rule">
          <div className="kl-wrap">
            <div className="kl-head">
              <h2>{c.today.title}</h2>
              <p className="kl-lede">{c.today.lede}</p>
            </div>
            <div className="kl-ledger">
              {[
                { column: c.today.exists, kind: "exists" },
                { column: c.today.missing, kind: "missing" },
              ].map(({ column, kind }) => (
                <div key={kind} className={`kl-ledger__col kl-ledger__col--${kind}`}>
                  <h3>{column.title}</h3>
                  <dl>
                    {column.items.map((item) => (
                      <div key={item.title}>
                        <dt>{item.title}</dt>
                        <dd>
                          <Inline text={item.body} />
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="plan" className="kl-sec kl-sec--rule">
          <div className="kl-wrap">
            <div className="kl-plan__head">
              <h2>{c.plan.title}</h2>
              <p className="kl-lede">{c.plan.lede}</p>
            </div>
            <div className="kl-plan__rows">
              {c.plan.rows.map((row) => (
                <div key={row.title} className="kl-plan__row">
                  <h3>{row.title}</h3>
                  <p>
                    <Inline text={row.body} />
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="limits" className="kl-sec kl-sec--sunk">
          <div className="kl-wrap">
            <div className="kl-head">
              <h2>{c.limits.title}</h2>
              <p className="kl-lede">{c.limits.lede}</p>
            </div>
            <dl className="kl-limits">
              {c.limits.items.map((item) => (
                <div key={item.title}>
                  <dt>{item.title}</dt>
                  <dd>
                    <Inline text={item.body} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="faq" className="kl-sec kl-sec--rule">
          <div className="kl-wrap">
            <div className="kl-head">
              <h2>{c.faq.title}</h2>
            </div>
            <dl className="kl-faq">
              {c.faq.items.map((item) => (
                <div key={item.q}>
                  <dt>{item.q}</dt>
                  <dd>
                    <Inline text={item.a} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="kl-sec kl-band">
          <div className="kl-wrap">
            <h2>
              {c.band.before}
              <span className="kl-italic">{c.band.accent}</span>
              {c.band.after}
            </h2>
            <p>{c.band.body}</p>
            <div className="kl-hero__ctas">
              <a href={REPO_URL} className="kl-btn kl-btn--cream">
                {c.band.follow}
              </a>
              <a href="#today" className="kl-textlink">
                {c.band.today}
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="kl-footer">
        <div className="kl-wrap">
          <div className="kl-footer__top">
            <div className="kl-footer__brand">
              <span className="kl-brand">
                <BrandMark size={20} />
                <span className="kl-brand__word">zoyya</span>
              </span>
              <p className="kl-footer__tag">{c.footer.tag}</p>
            </div>
            {[c.footer.product, c.footer.project, c.footer.legal].map((column) => (
              <div key={column.title}>
                <h3>{column.title}</h3>
                <ul>
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <FooterLink href={link.href}>{link.label}</FooterLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="kl-footer__bottom">
            <p>
              &copy; {new Date().getFullYear()} {LEGAL_ENTITY}. {c.footer.rights}
            </p>
            <p>{c.footer.madeIn}</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
