import type { ReactNode } from "react"
import { RootDocument } from "@/components/shared/root-document"
import { siteMetadata, siteViewport } from "@/lib/site/meta"

// Root layout of the pages in Indonesian: /id and /id/<page>.
export const metadata = siteMetadata("id")
export const viewport = siteViewport

export default function Layout({ children }: Readonly<{ children: ReactNode }>) {
  return <RootDocument lang="id">{children}</RootDocument>
}
