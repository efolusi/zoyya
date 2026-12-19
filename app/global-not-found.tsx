import type { Metadata } from "next"
import { NotFoundPage } from "@/components/features/landing/not-found-page"
import { RootDocument } from "@/components/shared/root-document"
import { siteMetadata, siteViewport } from "@/lib/landing/metadata"
import { NOT_FOUND_TITLE } from "@/lib/seo/not-found"

export const metadata: Metadata = {
  ...siteMetadata("en"),
  title: { absolute: NOT_FOUND_TITLE },
  robots: { index: false },
}
export const viewport = siteViewport

export default function GlobalNotFound() {
  return (
    <RootDocument lang="en">
      <NotFoundPage />
    </RootDocument>
  )
}
