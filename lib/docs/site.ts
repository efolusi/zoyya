import type { Metadata } from "next"
import { LANGS, type Lang } from "../site/i18n"
import { OG_PATHS } from "../site/meta"
import REFERENCE from "./reference.json"
import { GUIDES } from "./guides"

/**
 * The pages of the docs below /docs: the guides, the command index, a page per command and the error
 * index, in both languages, with the same slugs under /en and /id. Every list of docs pages (the routes, the side
 * list, the search, the sitemap, llms.txt) reads DOC_PAGES, so a page cannot be in one and not the other.
 */
export type Reference = typeof REFERENCE
export type Command = Reference["commands"][number]
export const REF: Reference = REFERENCE

export type DocKind = "guide" | "commands" | "command" | "errors"
export type DocPage = { kind: DocKind; slug: string; title: Record<Lang, string>; description: Record<Lang, string> }

/** The path of a docs page: /en/docs/commands/rule-create, /id/docs/commands/rule-create. */
export function docPath(lang: Lang, rest: string): string {
  return `/${lang}/docs/${rest}`
}

export const restOf = (page: DocPage) =>
  page.kind === "guide" ? `guides/${page.slug}` : page.kind === "command" ? `commands/${page.slug}` : page.kind

const SOON: Record<Lang, string> = { en: "Coming soon", id: "Segera hadir" }

/** What a command page says about who may run a command; /llms-full.txt says it in the same words. */
export const TIER: Record<string, Record<Lang, string>> = {
  read: { en: "Reads only. Anyone may run it, also an AI agent.", id: "Hanya membaca. Siapa pun boleh menjalankannya, juga agen AI." },
  change: { en: "Changes something. Some changes need a person, as listed below.", id: "Mengubah sesuatu. Sebagian perubahan butuh manusia, seperti tertulis di bawah." },
  person: { en: "A person only. An AI agent is refused.", id: "Hanya manusia. Agen AI ditolak." },
}

/** When a command needs more, in the words of its own help: "needs `--yes` after a person's yes" (internal/cli/help.go). */
export const APPROVAL: Record<string, Record<Lang, string>> = {
  person: { en: "Needs a person's yes when", id: "Butuh persetujuan manusia saat" },
  protected: { en: "Needs --yes, after a person's yes, when", id: "Butuh --yes, setelah manusia setuju, saat" },
  dangerous: { en: "Needs --yes, after a person's yes, when", id: "Butuh --yes, setelah manusia setuju, saat" },
  safety: { en: "Needs --yes, after a person's yes, when", id: "Butuh --yes, setelah manusia setuju, saat" },
}

export const ADMIN_NOTE: Record<Lang, string> = { en: "Needs admin rights: put sudo in front.", id: "Butuh hak admin: tambahkan sudo di depannya." }

function commandPage(c: Command): DocPage {
  const name = c.path
  const soon = (lang: Lang) => (c.soon ? `${SOON[lang]}. ` : "")
  return {
    kind: "command",
    slug: c.slug,
    title: { en: `${name} command`, id: `Perintah ${name}` },
    description: {
      en: `${soon("en")}${c.short.en}. The usage, flags, output and error codes of ${name}, from the catalogue that the command line prints.`,
      id: `${soon("id")}${c.short.id}. Cara pakai, flag, keluaran, dan kode error ${name}, dari katalog yang dicetak command line itu.`,
    },
  }
}

export const COMMANDS_PAGE: DocPage = {
  kind: "commands",
  slug: "commands",
  title: { en: "Zoyya command reference", id: "Referensi perintah Zoyya" },
  description: {
    en: `Every command of the Zoyya command line, with its flags, output and error codes, made from the catalogue the command line prints.`,
    id: `Setiap perintah command line Zoyya, dengan flag, keluaran, dan kode error-nya, dibuat dari katalog yang dicetak command line itu.`,
  },
}

export const ERRORS_PAGE: DocPage = {
  kind: "errors",
  slug: "errors",
  title: { en: "Zoyya error codes", id: "Kode error Zoyya" },
  description: {
    en: "Every error code of the Zoyya command line, with its exit code, what it means and what to do next. One code has one meaning and one exit code.",
    id: "Setiap kode error command line Zoyya, dengan kode keluar, artinya, dan langkah berikutnya. Satu kode punya satu arti dan satu kode keluar.",
  },
}

export const GUIDE_PAGES: DocPage[] = GUIDES.map((g) => ({ kind: "guide", slug: g.slug, title: g.title, description: g.description }))
export const COMMAND_PAGES: DocPage[] = REF.commands.map(commandPage)
export const DOC_PAGES: DocPage[] = [...GUIDE_PAGES, COMMANDS_PAGE, ...COMMAND_PAGES, ERRORS_PAGE]

/** Every docs path below /docs, both languages. */
export const DOC_PATHS = LANGS.flatMap((lang) => DOC_PAGES.map((page) => docPath(lang, restOf(page))))

export const commandBySlug = (slug: string) => REF.commands.find((c) => c.slug === slug)
export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug)

/** The commands in the order of the catalogue, grouped by their first word (rule, connection, audit). */
export function commandGroups(): { group: string; commands: Command[] }[] {
  const out: { group: string; commands: Command[] }[] = []
  for (const c of REF.commands) {
    const last = out.at(-1)
    if (last?.group === c.group) last.commands.push(c)
    else out.push({ group: c.group, commands: [c] })
  }
  return out
}

/** The metadata of one docs page: title, description, canonical, both languages, the social card. */
export function docMetadata(lang: Lang, page: DocPage): Metadata {
  const title = page.title[lang]
  const description = page.description[lang]
  const rest = restOf(page)
  const card = { url: OG_PATHS[lang], width: 1200, height: 630 }
  return {
    title: { absolute: `${title} | Zoyya` },
    description,
    alternates: { canonical: docPath(lang, rest), languages: { en: docPath("en", rest), id: docPath("id", rest), "x-default": "/" } },
    openGraph: { type: "article", locale: lang === "en" ? "en_US" : "id_ID", url: docPath(lang, rest), siteName: "Zoyya", title, description, images: [card] },
    twitter: { card: "summary_large_image", title, description, images: [OG_PATHS[lang]] },
  }
}
