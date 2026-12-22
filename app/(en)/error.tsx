"use client"

import { ErrorBody } from "@/components/site/notice"

// Error boundary of the pages of one language; the other language has its own.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorBody lang="en" error={error} reset={reset} />
}
