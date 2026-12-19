import type { ReactNode } from "react"
import { RootDocument } from "@/components/shared/root-document"
import { siteMetadata, siteViewport } from "@/lib/landing/metadata"

// Root layout of the Indonesian page: "/id".
export const metadata = siteMetadata("id")
export const viewport = siteViewport

export default function IndonesianLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <RootDocument lang="id">{children}</RootDocument>
}
