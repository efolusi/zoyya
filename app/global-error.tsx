"use client"

import { useEffect } from "react"

import "./global-error.css"

/**
 * Error boundary of the root layout itself: it must bring its own <html> and <body>, because the
 * layout may be what crashed, so it cannot use the site's styles or fonts. Its few rules are in
 * global-error.css, a linked file: the Content-Security-Policy refuses an inline <style>. Both
 * languages, since nothing of the request is known here. Colours follow the device (the site's
 * own switch may not have run).
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[zoyya site] root layout error:", error)
  }, [error])

  return (
    <html lang="en">
      <body className="ge-body">
        <main className="ge-main">
          <h1>Something went wrong</h1>
          <p>An unexpected error occurred. Try again, or reload the page.</p>
          <p lang="id">Terjadi kesalahan yang tidak terduga. Coba lagi, atau muat ulang halaman.</p>
          <button type="button" onClick={reset}>
            Try again / Coba lagi
          </button>
        </main>
      </body>
    </html>
  )
}
