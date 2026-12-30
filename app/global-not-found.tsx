import type { Metadata } from "next"
import { BothNotFoundPage } from "@/components/site/notice"
import { RootDocument } from "@/components/shared/root-document"
import { siteMetadata, siteViewport } from "@/lib/site/meta"
import { NOT_FOUND_TITLE } from "@/lib/seo/not-found"

export const metadata: Metadata = {
  ...siteMetadata("en"),
  title: { absolute: NOT_FOUND_TITLE.en },
  robots: { index: false },
}
export const viewport = siteViewport

export default function GlobalNotFound() {
  return (
    <RootDocument lang="en">
      <BothNotFoundPage />
    </RootDocument>
  )
}
