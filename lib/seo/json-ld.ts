import { EFOLUSI_URL, LICENSE_URL, RELEASE_TAG, REPO_URL } from "../addresses"
import { CLI_HOLDER, LEGAL_ENTITY } from "../legal"
import { PAGE_META } from "../site/meta"
import { pathOf, type Lang, type Page } from "../site/i18n"
import { docPath, restOf, type DocPage } from "../docs/site"
import { PRODUCTION_HOST } from "./hosts"
import { pageLastModified } from "./lastmod"

/**
 * The structured data of each page, in the one shape every Efolusi site uses: the company is one record
 * on efolusi.com (`ORGANIZATION_ID`), and each record here points to it. Built from the data the page
 * renders (titles, descriptions, the release, the licence), so it cannot say what the page does not.
 *
 * - home: the short Organization reference, WebSite and SoftwareApplication;
 * - any other page: BreadcrumbList;
 * - the docs page: BreadcrumbList, TechArticle dated by its content (lib/seo/lastmod.ts) and the holder of the
 *   command line, a Person, as its author, copyright holder and publisher.
 *
 * No rating, review, award or user number: there is nothing true to put in them.
 */
export const ORGANIZATION_ID = `${EFOLUSI_URL}/#organization`
const ORIGIN = `https://${PRODUCTION_HOST}`
const WEBSITE_ID = `${ORIGIN}/#website`
const SOFTWARE_ID = `${ORIGIN}/#software`

/** The systems the released command line ships for (the download page: Linux now, the rest Coming soon). */
export const OPERATING_SYSTEMS = "Linux"
/** The released version of the command line, the tag without its v. */
export const SOFTWARE_VERSION = RELEASE_TAG.replace(/^v/, "")

/** The name of each page in a breadcrumb: the words of the main menu, and of the download button. */
export const CRUMB: Record<Page, Record<Lang, string>> = {
  home: { en: "Zoyya", id: "Zoyya" },
  pricing: { en: "Pricing", id: "Harga" },
  compare: { en: "Compare", id: "Perbandingan" },
  security: { en: "Security", id: "Keamanan" },
  docs: { en: "Docs", id: "Dokumentasi" },
  download: { en: "Get Zoyya", id: "Dapatkan Zoyya" },
}

/** The h1 of the docs page, the headline of its TechArticle (components/site/pages/docs.tsx renders it). */
export const DOCS_HEADLINE: Record<Lang, string> = {
  en: "Zoyya docs, from the first command on",
  id: "Dokumentasi Zoyya, dari perintah pertama",
}

type Node = Record<string, unknown>
const url = (lang: Lang, page: Page) => `${ORIGIN}${pathOf(lang, page)}`
const publisher = { "@id": ORGANIZATION_ID }
/** The holder of the open command line, in person: he makes it and publishes it, as the legal text says. */
const HOLDER_ID = `${EFOLUSI_URL}/#holder`
const holder = { "@id": HOLDER_ID }

function homeGraph(lang: Lang): Node[] {
  return [
    { "@type": "Organization", "@id": ORGANIZATION_ID, name: "Efolusi", legalName: LEGAL_ENTITY, url: EFOLUSI_URL },
    { "@type": "WebSite", "@id": WEBSITE_ID, url: ORIGIN, name: "Zoyya", inLanguage: ["en", "id"], publisher },
    {
      "@type": "SoftwareApplication",
      "@id": SOFTWARE_ID,
      name: "Zoyya",
      description: PAGE_META.home[lang].description,
      url: url(lang, "home"),
      applicationCategory: "SecurityApplication",
      operatingSystem: OPERATING_SYSTEMS,
      softwareVersion: SOFTWARE_VERSION,
      license: LICENSE_URL,
      sameAs: [REPO_URL],
      offers: { "@type": "Offer", price: "0", priceCurrency: "IDR" },
      // The open command line is made and published by its holder in person (the footer names him); the company
      // publishes the site, the apps and Cloud.
      author: holder,
      copyrightHolder: holder,
      publisher: holder,
    },
    { "@type": "Person", "@id": HOLDER_ID, name: CLI_HOLDER },
  ]
}

function breadcrumb(lang: Lang, page: Page): Node {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: CRUMB.home[lang], item: url(lang, "home") },
      { "@type": "ListItem", position: 2, name: CRUMB[page][lang], item: url(lang, page) },
    ],
  }
}

function techArticle(lang: Lang, modified: string | undefined): Node {
  return {
    "@type": "TechArticle",
    headline: DOCS_HEADLINE[lang],
    description: PAGE_META.docs[lang].description,
    url: url(lang, "docs"),
    inLanguage: lang,
    // Left out when the build had no history to date it by, rather than a date that is not true.
    ...(modified ? { dateModified: modified } : {}),
    about: { "@id": SOFTWARE_ID },
    isPartOf: { "@id": WEBSITE_ID },
    // The docs describe the open command line: its holder, in person, wrote and publishes it.
    author: holder,
    copyrightHolder: holder,
    publisher: holder,
  }
}

/** The JSON-LD of one page, as one @graph. */
export function pageJsonLd(lang: Lang, page: Page, modified = pageLastModified(page)): Node {
  const graph = page === "home" ? homeGraph(lang) : page === "docs" ? [breadcrumb(lang, page), techArticle(lang, modified), { "@type": "Person", "@id": HOLDER_ID, name: CLI_HOLDER }] : [breadcrumb(lang, page)]
  return { "@context": "https://schema.org", "@graph": graph }
}

/**
 * The JSON-LD of a page below /docs: BreadcrumbList (Zoyya, Docs, the page) and a TechArticle. These pages
 * describe the open command line, so its holder, in person, is their author, copyright holder and publisher,
 * as the legal text says; the Person record is in the same graph.
 */
export function docPageJsonLd(lang: Lang, page: DocPage, modified = pageLastModified("reference")): Node {
  const own = `${ORIGIN}${docPath(lang, restOf(page))}`
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: CRUMB.home[lang], item: url(lang, "home") },
          { "@type": "ListItem", position: 2, name: CRUMB.docs[lang], item: url(lang, "docs") },
          { "@type": "ListItem", position: 3, name: page.title[lang], item: own },
        ],
      },
      {
        "@type": "TechArticle",
        headline: page.title[lang],
        description: page.description[lang],
        url: own,
        inLanguage: lang,
        ...(modified ? { dateModified: modified } : {}),
        about: { "@id": SOFTWARE_ID },
        isPartOf: { "@id": WEBSITE_ID },
        author: holder,
        copyrightHolder: holder,
        publisher: holder,
      },
      { "@type": "Person", "@id": HOLDER_ID, name: CLI_HOLDER },
    ],
  }
}

/** The text of the <script type="application/ld+json">: `<` escaped, so no text inside can close the tag. */
export function serialiseJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c")
}
