import type { ReactNode } from "react"
import { RootDocument } from "@/components/shared/root-document"
import { siteMetadata, siteViewport } from "@/lib/landing/metadata"

// Root layout of the English page: "/".
export const metadata = siteMetadata("en")
export const viewport = siteViewport

export default function EnglishLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <RootDocument lang="en">{children}</RootDocument>
}
