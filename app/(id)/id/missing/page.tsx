import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { NOT_FOUND_TITLE } from "@/lib/seo/not-found"

// /id/missing: the Indonesian 404 at an address of its own, prerendered with status 404 through
// app/(id)/id/not-found.tsx. Next has one 404 for a path no route matches (app/global-not-found.tsx, in both
// languages, as it cannot know the path); the Worker answers a path under /id that is not a page with this one
// instead (lib/lang-route.ts, notFoundInLanguage).
export const metadata: Metadata = {
  title: { absolute: NOT_FOUND_TITLE.id },
  robots: { index: false },
}

export default function Missing(): never {
  notFound()
}
