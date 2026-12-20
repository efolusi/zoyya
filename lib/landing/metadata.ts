import type { Metadata, Viewport } from "next"
import { siteOrigin } from "../seo/hosts"
import { COPY, PATHS, type Lang } from "./copy"
import { OG_PATHS, OG_SIZE } from "./og"

/**
 * The card a link shows in a chat or on a social network. The address is given
 * here, not found by a file convention, so that every page names the card of its
 * own language and a test can read it.
 */
function card(lang: Lang) {
  const { width, height } = OG_SIZE
  return { url: OG_PATHS[lang], width, height, alt: COPY[lang].meta.card }
}

/**
 * Metadata every page of one root layout starts from (title template, icons,
 * social card). The landing pages and the 404 add or replace parts of it.
 */
export function siteMetadata(lang: Lang): Metadata {
  const { meta, ogLocale } = COPY[lang]
  return {
    metadataBase: new URL(siteOrigin()),
    title: { default: "zoyya", template: "%s | zoyya" },
    description: meta.description,
    icons: {
      icon: "/icon.svg",
      // Setting `icons` replaces the file-convention tags, so app/apple-icon.png
      // has to be listed here or iOS never sees it.
      apple: "/apple-icon.png",
    },
    openGraph: {
      type: "website",
      locale: ogLocale,
      url: PATHS[lang],
      siteName: "zoyya",
      title: "zoyya",
      description: meta.description,
      images: [card(lang)],
    },
    twitter: {
      card: "summary_large_image",
      title: "zoyya",
      description: meta.description,
      images: [OG_PATHS[lang]],
    },
  }
}

/**
 * The browser bar takes the page colour of each theme: Meridian's --surface-page, copied here
 * because a <meta> cannot read a CSS token. test/landing-css.test.ts keeps the copy equal to the
 * installed Meridian.
 */
export const siteViewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FCFBF9" },
    { media: "(prefers-color-scheme: dark)", color: "#1C1814" },
  ],
}

/**
 * Metadata of one landing page. Both languages list each other as alternates,
 * so a search engine shows the page in the visitor's language.
 */
export function landingMetadata(lang: Lang): Metadata {
  const { meta, ogLocale } = COPY[lang]
  return {
    title: { absolute: meta.title },
    description: meta.description,
    alternates: {
      canonical: PATHS[lang],
      languages: { en: PATHS.en, id: PATHS.id, "x-default": PATHS.en },
    },
    // An openGraph or twitter object replaces the one of the layout, it does not
    // merge with it: the card is named again here.
    openGraph: {
      type: "website",
      locale: ogLocale,
      url: PATHS[lang],
      siteName: "zoyya",
      title: meta.title,
      description: meta.description,
      images: [card(lang)],
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
      images: [OG_PATHS[lang]],
    },
  }
}
