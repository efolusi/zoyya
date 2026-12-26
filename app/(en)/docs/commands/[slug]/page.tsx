import { notFound } from "next/navigation"
import { CommandPage } from "@/components/site/docs/pages"
import { COMMAND_PAGES, docMetadata } from "@/lib/docs/site"

// One page per command of the catalogue, all prerendered; any other slug is a 404.
export const dynamicParams = false

export function generateStaticParams() {
  return COMMAND_PAGES.map((page) => ({ slug: page.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = COMMAND_PAGES.find((p) => p.slug === slug)
  return page ? docMetadata("en", page) : {}
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!COMMAND_PAGES.some((p) => p.slug === slug)) notFound()
  return <CommandPage lang="en" slug={slug} />
}
