"use client"

import { ErrorBody } from "@/components/features/landing/error-body"

// Error boundary of the English page. The Indonesian page has its own, app/(id)/error.tsx.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorBody lang="en" error={error} reset={reset} />
}
