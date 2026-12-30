import type { Metadata } from "next"
import { NotFoundPage } from "@/components/site/notice"
import { NOT_FOUND_TITLE } from "@/lib/seo/not-found"

// The 404 of the Indonesian pages, in the Indonesian layout (lang="id"): for app/(id)/id/missing, which the Worker
// answers every path under /id that is not a page with (lib/lang-route.ts).
export const metadata: Metadata = {
  title: { absolute: NOT_FOUND_TITLE.id },
  robots: { index: false },
}

export default function NotFound() {
  return <NotFoundPage lang="id" />
}
