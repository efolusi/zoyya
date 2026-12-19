"use client"

import { ErrorBody } from "@/components/features/landing/error-body"

// Error boundary of the Indonesian page. The English page has its own, app/(en)/error.tsx.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorBody lang="id" error={error} reset={reset} />
}
