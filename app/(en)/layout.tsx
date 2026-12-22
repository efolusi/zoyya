import type { ReactNode } from "react"
import { RootDocument } from "@/components/shared/root-document"
import { siteMetadata, siteViewport } from "@/lib/site/meta"

// Root layout of the pages in English: /, /pricing, /compare, /security, /docs, /download.
export const metadata = siteMetadata("en")
export const viewport = siteViewport

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return <RootDocument lang="en">{children}</RootDocument>
}
