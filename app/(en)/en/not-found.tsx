import type { Metadata } from "next"
import { NotFoundPage } from "@/components/site/notice"
import { NOT_FOUND_TITLE } from "@/lib/seo/not-found"

// The 404 of the English pages, in the English layout (lang="en"): for app/(en)/en/missing, which the Worker
// answers every path under /en that is not a page with (lib/lang-route.ts).
export const metadata: Metadata = {
  title: { absolute: NOT_FOUND_TITLE.en },
  robots: { index: false },
}

export default function NotFound() {
  return <NotFoundPage lang="en" />
}
