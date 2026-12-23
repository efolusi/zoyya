import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare"
import type { NextConfig } from "next"
import { lastModifiedFromGit } from "./lib/seo/lastmod-git"

/**
 * The Content-Security-Policy of the site, one value for every response.
 *
 * Every page is prerendered, so there is no request to mint a nonce for. Next writes its page data
 * into the page as inline scripts (`self.__next_f.push(...)`), and the theme script (lib/theme.ts)
 * is inline so the device's theme is set before the first paint. Both need `'unsafe-inline'` in
 * `script-src`. What that costs is bounded: the site has no sign-in, no form, no input that is
 * written back into a page, no request to an API and no cookie, so an injected script would have
 * nothing to read and nowhere to send it. `script-src-attr 'none'` still refuses inline event
 * handlers, and nothing else is open: no framing, no other origin for scripts, styles, fonts,
 * images or requests, no plugin, no changed base address, no form sent elsewhere.
 *
 * What a page loads, and which directive lets it:
 * - scripts: the chunks under /_next/static (`'self'`), Next's inline data scripts and the theme
 *   script (`'unsafe-inline'`);
 * - styles: stylesheets under /_next/static, linked, none inline, no style attribute (`style-src 'self'`);
 * - fonts: woff2 files under /_next/static/media (`font-src 'self'`);
 * - images: the favicon and the Apple icon (`img-src 'self'`); the social cards are only named in <meta>;
 * - requests: none from the page itself; Next fetches page data from the same origin (`connect-src 'self'`).
 *
 * Cloudflare Web Analytics is on, as the product standards ask: it is the one analytics of every Efolusi
 * web page (cookieless, no personal data, no other tracker). Cloudflare adds its beacon to each page;
 * the beacon loads from static.cloudflareinsights.com after the load event (`script-src`) and posts to
 * /cdn-cgi/rum on the site's own origin (`connect-src 'self'`), or to cloudflareinsights.com. The
 * site's own code sends nothing anywhere (test/privacy.test.ts).
 *
 * Tests pin every directive (test/next-config.test.ts) and fail when a page would need more than
 * this allows (test/csp.test.ts). `pnpm run check:build` reads the same policy from a build.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
  "script-src-attr 'none'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self'",
  "connect-src 'self' https://cloudflareinsights.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ")

/** Sent with every response the Next routing layer answers: pages, static files, the 404, /healthz. */
export const SECURITY_HEADERS = [
  { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Older browsers ignore frame-ancestors; this one they read.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
]

/**
 * The release marker /healthz reports: the full commit GitHub Actions builds, or "dev" for any
 * other build. Inlined at build time (`env` below) because a Worker has no process environment of
 * its own to read.
 */
export function releaseOf(githubSha: string | undefined): string {
  return githubSha !== undefined && /^[0-9a-f]{40}$/.test(githubSha) ? githubSha : "dev"
}

const config: NextConfig = {
  reactStrictMode: true,
  // Remove X-Powered-By to avoid server fingerprinting.
  poweredByHeader: false,
  // PAGE_LASTMOD: the date each page's content last changed, read from git now (lib/seo/lastmod.ts).
  env: { RELEASE_SHA: releaseOf(process.env.GITHUB_SHA), PAGE_LASTMOD: JSON.stringify(lastModifiedFromGit()) },
  // The two languages are two root layouts (app/(en), app/(id)) and there is no layout above
  // them, so a path that matches no route has none to be rendered in. app/global-not-found.tsx is
  // a whole document for that case, prerendered at build time. Next 16 still marks the feature
  // experimental. Without it the 404 is Next's bare page (no <html lang>, no branding). A test
  // pins the flag and the file. Remove the flag once Next ships it as stable.
  // optimizePackageImports: @efolusi/meridian is one package entry that re-exports every part; this
  // makes an import of one part load that part's module only.
  experimental: { globalNotFound: true, optimizePackageImports: ["@efolusi/meridian"] },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }]
  },
}

if (process.env.NODE_ENV === "development") initOpenNextCloudflareForDev()

export default config
