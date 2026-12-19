/**
 * GET /healthz: the one health route of the site, the check the hosting rule asks for after a
 * deploy. The site has no database, so "healthy" means the Worker answers and says which
 * release it is: `release` is the commit the build ran on (GITHUB_SHA, inlined at build time by
 * next.config.mjs), or "dev" for a build outside CI. After a deploy, compare it with the tag's
 * commit from outside. Never cached: a stale answer would hide a deploy that did not land.
 */
export const dynamic = "force-dynamic"

export function GET() {
  return Response.json(
    { ok: true, release: process.env.RELEASE_SHA || "dev" },
    { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
  )
}
