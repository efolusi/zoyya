import { defineCloudflareConfig } from '@opennextjs/cloudflare';
import staticAssetsIncrementalCache from '@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache';

// Every page is prerendered at build time and never revalidated, so the
// prerendered output is served from the Worker's static assets. That holds
// because no layout or page reads the request (no headers() or cookies()): the
// language is the root layout, app/(en) or app/(id), not a header. `next build`
// lists every route as static (○); a ƒ there means a page is rendered on every
// request again, which the free plan's 10 ms of CPU a request may not allow.
//
// The build command also writes the Markdown copy of each page into public/, after `next build` made the page and
// before OpenNext copies public/ into the Worker's assets (tools/markdown.mjs).
export default {
  ...defineCloudflareConfig({
    incrementalCache: staticAssetsIncrementalCache,
    enableCacheInterception: true
  }),
  buildCommand: 'pnpm run build && node tools/markdown.mjs'
};
