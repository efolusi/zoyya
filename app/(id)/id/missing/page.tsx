import type { Metadata } from "next"
import { NotFoundPage } from "@/components/site/notice"
import { NOT_FOUND_TITLE } from "@/lib/seo/not-found"

// /id/missing: the Indonesian 404, a page of the Indonesian layout (lang="id"), prerendered like every other page. The
// Worker answers it, and every path under /id that is not a page, with status 404 (lib/lang-route.ts,
// notFoundInLanguage). It calls no notFound(): Next renders a notFound() of a prerendered page as its own error
// document, not in the layout. Next's one 404 for every other path stays app/global-not-found.tsx.
export const metadata: Metadata = {
  title: { absolute: NOT_FOUND_TITLE.id },
  robots: { index: false },
}

export default function Missing() {
  return <NotFoundPage lang="id" />
}
