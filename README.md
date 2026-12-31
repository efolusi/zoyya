# Zoyya site

The website of Zoyya, the open-source per-program firewall from the command line ([sgnd/zoyya](https://github.com/sgnd/zoyya)), live at [zoyya.efolusi.com](https://zoyya.efolusi.com).
It is a Next.js site built with OpenNext and served by the Cloudflare Worker `zoyya` (`wrangler.jsonc`) on `zoyya.efolusi.com`.

Six pages, in English under `/en` and in Indonesian under `/id`: the product (`/en`, `/id`), pricing, the comparison
with other firewalls, security, the docs and the download page (`/en/pricing`, `/id/pricing` and so on). They are built
from the approved design of 2026-12-22, on Meridian (pinned exactly in `package.json`).

The site shows Zoyya as the product it will ship. What the command line does today is shown as working; every part that
is not built yet keeps its place with a "Coming soon" label. Every command, flag and sample output on the site is
checked against the command line itself (see below).

Each language has its own root layout, `app/(en)` (pages in `app/(en)/en`) and `app/(id)` (pages in `app/(id)/id`), so `<html lang>` is right on every page and every page
is prerendered at build time. The one route that is not is `/healthz` (see below).

The language rule of every Efolusi site (Meridian's `@efolusi/meridian/lang`) runs in `worker.ts`, in front of the
pages (`lib/lang-route.ts`). Every page has one fixed address per language, and those never redirect by visitor.
`/` is not a page, only the picker: a `307` to `/en` or `/id`, in this order: the stored choice (cookie `lang`), the
browser language, the country, then English, with `Cache-Control: private, no-store` and `Vary`. The English addresses
from before `/en` (`/pricing`, `/docs/<page>` and the other page names) are a permanent `308` to the same page under
`/en`, because links from outside point there. A page's canonical is the page itself; `hreflang` names `/en/...`,
`/id/...` and `/` as `x-default`. The sitemap and every link use the fixed addresses, and the language switch links
to the same page in the other language. Each page's own script stores its language in the cookie `lang` when it
loads (Meridian's `languageCookie`, in `components/shared/remember-language.tsx`), so a reader who opened `/en` on
purpose gets `/en` from `/` next time. No page answer carries `Set-Cookie`, so a cache may keep a page. The theme choice is kept by Meridian's theme
button (localStorage `efolusi-theme` and the cookie `efolusi_theme`). A path under `/en` or `/id` that is not a page gets
the 404 of its language, an ordinary page prerendered at `/en/missing` and `/id/missing`, which `worker.ts` answers
with status 404 (`lib/lang-route.ts`); any other path gets the one 404 of both languages (`app/global-not-found.tsx`).

- `app/`: the routes, the social cards (`app/og/<lang>.png`), `robots.txt` (Meridian's, with the named AI crawlers and the Content-Signal line), the sitemap, `llms.txt`, `llms-full.txt` and `/healthz`.
- `components/site/`: the pages (`pages/`), the header (Meridian's `SiteHeader`, its tools as data) and the footer
  (`chrome.tsx`), the controls that need a script (`controls.tsx`: copy, replay of the flow, the moments), the pictures (`art.tsx`, `art-data.ts`) and the
  one stylesheet (`site.css`).
- `components/site/art-data.ts`: the isometric pictures, drawn by `tools/art.mjs`, which also writes `art.css` (each
  picture's frame and the place of its labels) and `test/art-scenes.json` (what each picture drew, for the tests).
  Change the script, run it, commit all three. A link runs on the ground from the centre of one part to the centre of
  the other, under both, along the two ground axes with one bend at most; a label stands clear on an upright leader.
  `test/art.test.ts` and `test/browser/art.e2e.ts` hold those rules; a look at every picture at 2x decides.
- `public/assets/moments/`: the two scroll moments of the home page; `public/brands/`: the logos of the agents and tools
  named on the pages (`icons-credits.json` names their source and licence; each mark is its owner's trademark).
- `lib/addresses.ts`: every address of ours the site shows. No other file spells one out; the pages of other products
  the compare page cites stay on that page (`SOURCES` in `components/site/pages/compare.tsx`). `test/addresses.test.ts`
  keeps each link on a host that answers.
- `lib/site/`: the languages and paths (`i18n.ts`), the titles, descriptions and social card (`meta.ts`).
- `lib/cache.ts`, `lib/lang-route.ts` and `worker.ts`: the cache rule of a page (see Deploy) and the language rule.
- `lib/agent-answer.ts` and `tools/markdown.mjs`: what an AI agent gets (see below).
- `next.config.ts`: the security headers, with the one Content-Security-Policy and the reasons for each directive.

## What an AI agent gets

The site follows the agent readiness standard of every Efolusi site, with the shared code of Meridian
(`@efolusi/meridian/agent`).

- Every page answers its Markdown to `Accept: text/markdown`, and the same file at its address with `.md`
  (`/en/pricing.md`). `tools/markdown.mjs` makes the copies from the prerendered pages in the Worker build
  (`buildCommand` in `open-next.config.ts`), into `public/`, which git ignores there. `pnpm dev` and `next start` have none.
  The install tabs carry every tab for the copy in `data-markdown`; `test/markdown.test.ts` and `check:build` compare the
  text of each page with its copy, so a part that is dropped fails.
- Every HTML page carries a `Link` header to `/llms.txt` and to its Markdown copy, and `Vary: Accept`
  (`lib/agent-answer.ts`, in `worker.ts`). The picker at `/` names the copy of the page it leads to.
- `/llms.txt` links the Markdown copy of every page; `/llms-full.txt` holds the whole docs in one file. The JSON-LD of the
  home page names the release of `lib/addresses.ts`, and CI checks that it is the newest.

CI starts the built Worker and asks it all of this (`tools/check-agents.mjs`). The same check reads the live site:

```bash
node tools/check-agents.mjs https://zoyya.efolusi.com
```

## The site and the command line

`cli-version.json` pins the commit of `sgnd/zoyya` the site describes. `lib/cli/command-table.json` is read from that
commit by `tools/cli-table.mjs`: every command with its flags, which commands are built, the help, the two sample outputs
the pages print, the exit codes, the safety tier sentences and the keys and actions of a rule. It builds the command line
with the version of `RELEASE_TAG` stamped in, as the release workflow does, so a sample prints the version a person installs.

- `test/cli-table.test.ts` fails when a page names a command or a flag that does not exist, shows a command as working
  that is not built (or labels one Coming soon that is), or prints an output that is not the command line's own.
- `test/cli-source.test.ts` checks `command-table.json` against the source of the pinned commit. It runs in CI, which
  checks `sgnd/zoyya` out at that commit; locally it runs when `ZOYYA_CLI_DIR` names such a checkout.

When a release of the command line adds, renames or removes a command or a flag, or changes an output, move the pin in
the same release cycle:

```bash
git clone https://github.com/sgnd/zoyya.git zoyya-cli && git -C zoyya-cli checkout <new commit>
# put the commit in cli-version.json and in the ref: of .github/workflows/ci.yml
node tools/cli-table.mjs zoyya-cli     # needs Go; writes lib/cli/command-table.json
ZOYYA_CLI_DIR=$PWD/zoyya-cli pnpm test # names every page that must change
```

A command that ships moves from "Coming soon" to "Available" on its own where the page reads the table (the docs page,
the help block); elsewhere the test names the place. `test/ci.test.ts` keeps the pin and CI in step.

## The docs pages

The pages below `/docs` (four guides, a page per command, the command index and the error codes, in English and
Indonesian) are made from `lib/docs/catalogue.json`, the output of `zoyya schema -o json` of the release the site offers.

- `tools/docs-gen.mjs` writes `lib/docs/reference.json` from the catalogue and the Indonesian words in
  `lib/docs/words.id.json`. It stops on a text with no Indonesian words and on words the catalogue no longer has.
  It writes the examples of a command that needs admin rights with `sudo` in front, and marks the flags the release
  answers `NOT_BUILT` for (`FLAGS_SOON`, held to the source of the pinned commit by `test/cli-source.test.ts`); an
  example that gives such a flag is left out. It adds a line under a flag whose catalogue words leave out the values it
  takes or what it does on Linux (`FLAG_NOTES`, held to the source the same way). At a new release, read `FLAGS_SOON`
  and `FLAG_NOTES` again.
- `lib/docs/guides.ts` holds the guides, `lib/docs/errors.ts` what each error code means and what to do. A sample
  output in a guide is quoted word for word from the README, a test or the code of the command line that prints it.
- `test/docs.test.ts` fails when `reference.json` differs from what the script makes now, when the catalogue is not of
  the release in `lib/addresses.ts`, when a guide names a command that is not built or a flag it does not take, and
  when a page links to an anchor that is not there.

At a new release, build the command line at its tag, then:

```bash
zoyya schema -o json > lib/docs/catalogue.json
node tools/docs-gen.mjs                # writes lib/docs/reference.json; names any missing Indonesian text
pnpm test
```

## Motion

The motion layer is at the end of `site.css`, inside `prefers-reduced-motion: no-preference`; under reduced motion
nothing moves.

- Each page's hero enters once: the lines below the heading (`.enter`) rise and sharpen, the picture (`.enter-art`)
  follows. The h1 takes no part: it is the LCP text on a phone, so it stands in place from the first frame. Faded in
  from opacity 0, it held LCP near 4 s. `test/pages.test.ts` and `test/site-css.test.ts` fail when an h1 gets the
  entrance again.
- The flow lines of the pictures run for 4.5 s and rest on their finished frame, the frame reduced motion shows.
  They play again on the pointer, on focus in their section, and when scrolled back into view (`FlowReplay`).
  No page has a control that starts or pauses motion: nothing moves for more than 5 s (WCAG 2.2.2).

## Develop

Node 26.13.1 and pnpm 11.24.0 (`npm install -g pnpm@11.24.0`).

```bash
pnpm install
pnpm dev        # http://localhost:3000
pnpm test
pnpm lint
pnpm typecheck
pnpm preview    # builds with OpenNext and serves it with wrangler, the way Cloudflare runs it
```

The folder `zoyya-cli/` is ignored by git, the tests, the linter and the type check.

`pnpm run check:build` reads a build, not the source: after `pnpm run build` it checks every built page, its headers and
its stylesheets against the Content-Security-Policy (`ZOYYA_BUILD_DIR=.open-next` for the Worker build). CI runs it.

`pnpm test:browser` reads the rendered pages in headless Chrome: start the build (`pnpm exec next start -p 3000`) and
set `SITE_URL=http://127.0.0.1:3000` (`CHROME_PATH` when Chrome is not in its usual place). CI runs it after the build.

## `/healthz`

`GET /healthz` answers `{"ok":true,"release":"<commit>"}` with `Cache-Control: no-store`. The site has no database, so
"healthy" means the Worker answers and says which build it is. The commit is `GITHUB_SHA`, which GitHub Actions sets in
every step; `next.config.ts` inlines it at build time. A build outside CI says `"release":"dev"`. Every page names the
same commit in `<meta name="release">`.

## Analytics

Cloudflare Web Analytics is on, the one analytics of Efolusi web pages (cookieless, no personal data, no other
tracker). Cloudflare adds its beacon to each page; the Content-Security-Policy allows its script host
(`static.cloudflareinsights.com`) and its report address (`/cdn-cgi/rum` on the site, or `cloudflareinsights.com`). The
site's own code sends nothing. The beacon loads after the `load` event and may keep the network busy for a moment:
checks of the site wait for `load`, not for network idle.

## Deploy

`.github/workflows/deploy.yml` deploys from a `v*` tag on `main`, with the `CLOUDFLARE_API_TOKEN` secret and the
`CLOUDFLARE_ACCOUNT_ID` variable of the `production` environment. Every change reaches `main` through a pull request.

Next marks a prerendered page `s-maxage=31536000` and OpenNext adds `stale-while-revalidate`, so a cache in front could
serve the old page once more after a deploy. `worker.ts` wraps OpenNext's Worker and answers every page with
`Cache-Control: public, max-age=0, must-revalidate` (`lib/cache.ts`); static files come from the asset binding with
its own rule, and those under `/_next/static` change their names with their content.

After the deploy, `tools/check-deploy.mjs` waits until `/healthz` names the tag's commit, then reads `/en`, `/id`,
`/en/pricing` and `/en/docs` until each is the page of that commit, and checks that each has that rule and carries no
`Set-Cookie`. It tries each
address 30 times, 5 s apart; an error answer or a failed request is tried again within that wait. A new deployment
takes up to a few seconds to reach every Cloudflare location, and until then a request may still be answered by the
version before ([version skew](https://developers.cloudflare.com/workers/versions-and-deployments/version-skew/)), so
one new `/healthz` does not make the next page new. A page that stays old fails the deploy, naming the path and its
last answer or error. A page with `Cf-Cache-Status` `HIT`, `STALE`, `UPDATING` or `REVALIDATED` fails at once: a
Cloudflare cache answered it, not the Worker.

## Security

Report a vulnerability in the site privately, as [SECURITY.md](SECURITY.md) says. Do not open a public issue for it.

## Licence

The [Efolusi Reference License](LICENSE). The logos in `public/brands/` belong to their owners (`icons-credits.json`).
