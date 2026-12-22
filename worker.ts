/**
 * The Worker: OpenNext's, with one change on the way out. Every page leaves with the cache rule of
 * lib/cache.ts, so a deploy is served at once (the deploy workflow checks it). wrangler.jsonc names this
 * file as `main`; OpenNext builds .open-next/worker.js before wrangler bundles this one.
 */
// @ts-ignore -- .open-next/worker.js is written by `opennextjs-cloudflare build` and has no types.
import handler from "./.open-next/worker.js"
import { withPageCache } from "./lib/cache"

/** The bindings of wrangler.jsonc: only the static assets. */
type Env = { ASSETS: { fetch(request: Request): Promise<Response> } }
/** The part of the Workers execution context OpenNext uses. */
type Context = { waitUntil(promise: Promise<unknown>): void; passThroughOnException(): void }

// OpenNext's worker.js also exports DOQueueHandler, DOShardedTagCache and BucketCachePurge. They are Durable
// Object classes for bindings this site does not declare; export them again here if wrangler.jsonc ever does.
export default {
  async fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    return withPageCache(await handler.fetch(request, env, ctx))
  },
}
