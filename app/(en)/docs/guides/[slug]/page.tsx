import { notFound } from "next/navigation"
import { GuidePage } from "@/components/site/docs/pages"
import { GUIDE_PAGES, docMetadata } from "@/lib/docs/site"

// One page per guide, all prerendered; any other slug is a 404.
export const dynamicParams = false

export function generateStaticParams() {
  return GUIDE_PAGES.map((page) => ({ slug: page.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const page = GUIDE_PAGES.find((p) => p.slug === slug)
  return page ? docMetadata("en", page) : {}
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!GUIDE_PAGES.some((p) => p.slug === slug)) notFound()
  return <GuidePage lang="en" slug={slug} />
}
