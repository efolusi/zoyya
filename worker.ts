/**
 * The Worker: OpenNext's, with one change on the way out. Every page leaves with the cache rule of
 * lib/cache.ts, so a deploy is served at once (the deploy workflow checks it). wrangler.jsonc names this
 * file as `main`; OpenNext builds .open-next/worker.js before wrangler bundles this one.
 */
// @ts-ignore -- .open-next/worker.js is written by `opennextjs-cloudflare build` and has no types.
import handler from "./.open-next/worker.js"
import { withPageCache } from "./lib/cache"

export default {
  async fetch(request: Request, env: unknown, ctx: unknown): Promise<Response> {
    return withPageCache(await handler.fetch(request, env, ctx))
  },
}
