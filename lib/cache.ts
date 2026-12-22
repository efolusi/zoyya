/**
 * How long a page may be kept by a cache between the visitor and the Worker. Next marks a prerendered page
 * `s-maxage=31536000` (and OpenNext adds `stale-while-revalidate`): a shared cache may then keep the old
 * page for a year and serve it once more after a deploy. A page of this site is small and the Worker
 * answers it from its static assets, so nothing is gained by keeping it: every cache asks again, and a
 * deploy is seen at once. Static files (/_next/static, /assets, /brands) do not pass through the Worker: the
 * asset binding serves them with its own rule (public, max-age=0, must-revalidate, read under wrangler dev
 * on 2026-12-23), and the files under /_next/static change their names with their content.
 *
 * Cloudflare itself keeps no copy of a Worker's answer (no `cache` block in wrangler.jsonc, no Cf-Cache-Status
 * on a page). A page that is still the old one in the first seconds after a deploy comes from the version
 * before, which some locations still run until the deployment has reached them (version skew). The deploy
 * check waits that out, and fails a page a Cloudflare cache answered (tools/check-deploy.mjs).
 */
export const PAGE_CACHE_CONTROL = "public, max-age=0, must-revalidate"

/** A page (HTML, or the RSC payload a link may prefetch) answered with PAGE_CACHE_CONTROL; anything else as it is. */
export function withPageCache(response: Response): Response {
  const type = response.headers.get("content-type") ?? ""
  if (!type.startsWith("text/html") && !type.startsWith("text/x-component")) return response
  const headers = new Headers(response.headers)
  headers.set("Cache-Control", PAGE_CACHE_CONTROL)
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers })
}
