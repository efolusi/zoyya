import type { Metadata, Viewport } from "next"
import { siteOrigin } from "../seo/hosts"
import { LANGS, PAGES, pathOf, type Lang, type Page } from "./i18n"

/** The title and description of each page, in each language: the words of the approved design. */
export const PAGE_META: Record<Page, Record<Lang, { title: string; description: string }>> = {
  home: {
    en: {
      title: "zoyya: the per-program firewall for you and your AI agents",
      description:
        "See which program talks to which host, and allow or deny each one by your rules. Open source, from the command line, for your own computer and the agents you run on it.",
    },
    id: {
      title: "zoyya: firewall per program untuk Anda dan agen AI Anda",
      description:
        "Lihat program mana yang berbicara dengan host mana, lalu izinkan atau tolak masing-masing lewat aturan Anda. Sumber terbuka, dari baris perintah, untuk komputer Anda sendiri.",
    },
  },
  pricing: {
    en: {
      title: "zoyya pricing: free on your own computer",
      description: "The zoyya command line is free and open source. The apps and zoyya Cloud are the paid plan: Coming soon.",
    },
    id: {
      title: "Harga zoyya: gratis di komputer Anda sendiri",
      description: "Baris perintah zoyya gratis dan bersumber terbuka. Aplikasi dan zoyya Cloud adalah paket berbayar: Segera hadir.",
    },
  },
  compare: {
    en: {
      title: "zoyya next to Little Snitch and LuLu",
      description: "How the zoyya command line compares with Little Snitch and LuLu, fact by fact, from each product's own pages.",
    },
    id: {
      title: "zoyya di samping Little Snitch dan LuLu",
      description: "Perbandingan baris perintah zoyya dengan Little Snitch dan LuLu, fakta demi fakta, dari halaman masing-masing produk.",
    },
  },
  security: {
    en: {
      title: "zoyya security: an agent can help, never loosen",
      description:
        "How zoyya keeps a person in charge of every rule that loosens: safety tiers, a caller read from the kernel, guarded files and an audit record. With its limits.",
    },
    id: {
      title: "Keamanan zoyya: agen boleh membantu, tidak pernah melonggarkan",
      description:
        "Cara zoyya memastikan manusia memegang setiap aturan yang melonggarkan: tingkat keamanan, pemanggil yang dibaca dari kernel, file yang dijaga, dan catatan audit.",
    },
  },
  docs: {
    en: {
      title: "zoyya docs: first steps, the rule file, AI agents",
      description: "Start with zoyya: the five first commands, the grammar, the rule file, the JSON envelope and the exit codes an agent reads.",
    },
    id: {
      title: "Dokumentasi zoyya: langkah pertama, file aturan, agen AI",
      description: "Mulai dengan zoyya: lima perintah pertama, tata bahasanya, file aturan, amplop JSON, dan kode keluar yang dibaca agen.",
    },
  },
  download: {
    en: {
      title: "Get zoyya: the per-program firewall from the command line",
      description: "Install the zoyya command line on Linux from a deb or rpm package, for amd64 or arm64, or build it from source. macOS, Windows and the apps: Coming soon.",
    },
    id: {
      title: "Dapatkan zoyya: firewall per program dari baris perintah",
      description: "Pasang baris perintah zoyya di Linux dari paket deb atau rpm, untuk amd64 atau arm64, atau bangun dari kode sumber. macOS, Windows, dan aplikasinya: Segera hadir.",
    },
  },
}

/** The release of the logo files in public/ (efolusi/efolusi, brand/logos), carried by the icon addresses. */
export const ICON_VERSION = "2026-12-24"

/** The tagline of the social card, in each language. */
export const CARD: Record<Lang, string> = {
  en: "The per-program firewall for you and your AI agents",
  id: "Firewall per program untuk Anda dan agen AI Anda",
}

const OG_LOCALE: Record<Lang, string> = { en: "en_US", id: "id_ID" }

/** Size of the social card, the one every network accepts as a large image. */
export const OG_SIZE = { width: 1200, height: 630 } as const

/** Where each language's card is served (app/og/<lang>.png). */
export const OG_PATHS: Record<Lang, string> = { en: "/og/en.png", id: "/og/id.png" }

/** The texts of the 404 and the error screen. */
export const NOTICE: Record<Lang, { notFound: { title: string; body: string; home: string }; errors: { title: string; body: string; retry: string; reload: string } }> =
  {
    en: {
      notFound: { title: "This page is not here", body: "The link may be old, or the page may have moved.", home: "Go to zoyya" },
      errors: { title: "Something went wrong", body: "An unexpected error occurred. Try again, or reload the page.", retry: "Try again", reload: "Reload the page" },
    },
    id: {
      notFound: { title: "Halaman ini tidak ada", body: "Tautannya mungkin sudah lama, atau halamannya sudah dipindahkan.", home: "Ke beranda zoyya" },
      errors: {
        title: "Terjadi kesalahan",
        body: "Terjadi kesalahan yang tidak terduga. Coba lagi, atau muat ulang halaman.",
        retry: "Coba lagi",
        reload: "Muat ulang halaman",
      },
    },
  }

/** The label of the skip link, the first stop of the Tab key on every page. */
export const SKIP_LABEL: Record<Lang, string> = { en: "Skip to content", id: "Lompat ke konten" }

function card(lang: Lang) {
  const { width, height } = OG_SIZE
  return { url: OG_PATHS[lang], width, height, alt: CARD[lang] }
}

/**
 * Metadata every page of one root layout starts from (title template, icons, social card, the release
 * marker). The pages and the 404 add or replace parts of it. `release` is the commit the build was made
 * from (next.config.ts), so the deploy workflow can see that a page is the new one.
 */
export function siteMetadata(lang: Lang): Metadata {
  const description = PAGE_META.home[lang].description
  return {
    metadataBase: new URL(siteOrigin()),
    title: { default: "zoyya", template: "%s | zoyya" },
    description,
    // The favicon set of efolusi/efolusi (brand/logos/favicons/zoyya), copied into public/ as is. `?v=` is the
    // release of the logo files, so browsers fetch the new icons; /favicon.ico also answers without it.
    icons: {
      icon: [
        { url: `/favicon.ico?v=${ICON_VERSION}`, sizes: "32x32" },
        { url: `/icon.svg?v=${ICON_VERSION}`, type: "image/svg+xml" },
      ],
      apple: `/apple-touch-icon.png?v=${ICON_VERSION}`,
    },
    manifest: "/manifest.webmanifest",
    other: { release: process.env.RELEASE_SHA ?? "dev" },
    openGraph: { type: "website", locale: OG_LOCALE[lang], url: pathOf(lang, "home"), siteName: "zoyya", title: "zoyya", description, images: [card(lang)] },
    twitter: { card: "summary_large_image", title: "zoyya", description, images: [OG_PATHS[lang]] },
  }
}

/**
 * Metadata of one page. Both languages list each other as alternates, so a search engine shows the page
 * in the visitor's language.
 */
export function pageMetadata(lang: Lang, page: Page): Metadata {
  const { title, description } = PAGE_META[page][lang]
  const languages = Object.fromEntries([...LANGS.map((l) => [l, pathOf(l, page)]), ["x-default", pathOf("en", page)]])
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: pathOf(lang, page), languages },
    // An openGraph or twitter object replaces the one of the layout, it does not merge with it: the card is named again here.
    openGraph: { type: "website", locale: OG_LOCALE[lang], url: pathOf(lang, page), siteName: "zoyya", title, description, images: [card(lang)] },
    twitter: { card: "summary_large_image", title, description, images: [OG_PATHS[lang]] },
  }
}

/**
 * The browser bar takes the page colour of each theme: Meridian's --surface-page, copied here because a
 * <meta> cannot read a CSS token. test/landing-css.test.ts keeps the copy equal to the installed Meridian.
 */
export const siteViewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FCFBF9" },
    { media: "(prefers-color-scheme: dark)", color: "#1C1814" },
  ],
}

/** Every page path of the site, both languages. */
export const ALL_PATHS = LANGS.flatMap((lang) => PAGES.map((page) => pathOf(lang, page)))
