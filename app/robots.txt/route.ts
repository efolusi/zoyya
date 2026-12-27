import { PRODUCTION_HOST, isProductionHost } from "@/lib/seo/hosts"

/**
 * The one Content-Signal value: pages may be indexed, used in an AI answer and used for training. A route
 * handler, because Next's robots metadata has no field for this line.
 */
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=yes"

export const dynamic = "force-static"

/** Only the production host is indexable; every other host (local, previews) answers Disallow, and names no sitemap. */
export function robotsTxt(): string {
  if (!isProductionHost()) return ["User-Agent: *", "Disallow: /", ""].join("\n")
  const origin = `https://${PRODUCTION_HOST}`
  return [
    "User-Agent: *",
    `Content-Signal: ${CONTENT_SIGNAL}`,
    "Allow: /",
    "Disallow: /healthz",
    // The shell Next serves for a crash of the root layout: it is not a page.
    "Disallow: /_global-error",
    "",
    `Host: ${origin}`,
    `Sitemap: ${origin}/sitemap.xml`,
    "",
  ].join("\n")
}

export function GET() {
  return new Response(robotsTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
