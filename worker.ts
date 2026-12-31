/**
 * The Worker: OpenNext's, with the language rule in front (lib/lang-route.ts: the picker at `/` and the 308 from the
 * old English addresses to /en), a 404 under /en or /id answered in the language of its path (lib/lang-route.ts),
 * the Markdown copy of a page for an agent that asks for it (lib/agent-answer.ts), and one change on the way out.
 * Every page leaves with the cache rule of
 * lib/cache.ts, so no cache keeps an old page (the deploy workflow checks it). wrangler.jsonc names this
 * file as `main`; OpenNext builds .open-next/worker.js before wrangler bundles this one.
 */
// @ts-ignore -- .open-next/worker.js is written by `opennextjs-cloudflare build` and has no types.
import handler from "./.open-next/worker.js"
import { answerForAgents } from "./lib/agent-answer"
import { withPageCache } from "./lib/cache"
import { languageRedirect, notFoundInLanguage } from "./lib/lang-route"

/** The bindings of wrangler.jsonc: only the static assets. */
type Env = { ASSETS: { fetch(request: Request): Promise<Response> } }
/** The part of the Workers execution context OpenNext uses. */
type Context = { waitUntil(promise: Promise<unknown>): void; passThroughOnException(): void }

// OpenNext's worker.js also exports DOQueueHandler, DOShardedTagCache and BucketCachePurge. They are Durable
// Object classes for bindings this site does not declare; export them again here if wrangler.jsonc ever does.
export default {
  async fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    const redirect = languageRedirect(request)
    if (redirect) return redirect
    return answerForAgents(request, (file) => env.ASSETS.fetch(file), async () => {
      const response = await handler.fetch(request, env, ctx)
      return withPageCache(await notFoundInLanguage(request, response, (page) => handler.fetch(page, env, ctx)))
    })
  },
}
