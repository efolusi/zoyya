import { robotsTxt as publicRobots, signInRobotsTxt } from "@efolusi/meridian/agent"
import { PRODUCTION_HOST, isProductionHost } from "@/lib/seo/hosts"

export const dynamic = "force-static"

/**
 * The robots.txt of every Efolusi site (Meridian's @efolusi/meridian/agent): every crawler and each named AI
 * crawler may read the pages, with the one Content-Signal value. Only the production host is indexable; every
 * other host (local, previews) keeps every crawler out, and names no sitemap.
 *
 * Kept out: /healthz, and the shell Next serves for a crash of the root layout. Neither is a page.
 */
export function robotsTxt(): string {
  if (!isProductionHost()) return signInRobotsTxt()
  return publicRobots({ sitemap: `https://${PRODUCTION_HOST}/sitemap.xml`, disallow: ["/healthz", "/_global-error"] })
}

export function GET() {
  return new Response(robotsTxt(), { headers: { "Content-Type": "text/plain; charset=utf-8" } })
}
