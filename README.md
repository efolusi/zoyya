# zoyya site

The website of zoyya: the landing page of the open-source command line (https://github.com/sgnd/zoyya).
It is a Next.js site built with OpenNext and served by the Cloudflare Worker `zoyya` (`wrangler.jsonc`) on `zoyya.efolusi.com`.

The page shows zoyya as the product it is, in the present tense: what the command line does at one commit
(`CHECKED_COMMIT`), a real terminal run of that commit, and, with a "Coming soon" label, each part that is not built
yet. It offers no install line, no price, no sign-in, no waitlist and no form, because none of them exists.

The landing page is English at `/` and Indonesian at `/id`. All its text is in `lib/landing/copy.ts`. Every line of the
terminal session on the page, and every statement about the repository, is read from the files of that commit by
`test/cli-source.test.ts`.

Each language has its own root layout, `app/(en)` and `app/(id)`, so `<html lang>` is right on both and every page is
prerendered at build time. The one route that is not is `/healthz` (see below).

- `app/`: the pages, the social cards (`app/og/<lang>.png`), `robots.txt`, the sitemap and `/healthz`.
- `components/features/landing/`: the landing page, its stylesheet, the 404 and the error body.
- `lib/addresses.ts`: every address the site shows. No other file spells a host out; `test/addresses.test.ts` keeps each link on a host that answers.
- `lib/landing/copy.ts`: the text, the commit and the terminal session.
- `next.config.ts`: the security headers, with the one Content-Security-Policy and the reasons for each directive.

Pages that do not exist yet: the docs (install, commands, configuration, the agent skill), and anything with an account,
a price or a cloud. They come when the command line has something to document.

## When the command line changes

The page is true of one commit. When the command line moves on, read the page against the new files, change every
sentence that is no longer true (the "Works today" and "Coming soon" columns, the features, the terminal session and the
FAQ), and move a part from "Coming soon" to "Works today" when it ships. Then move
`CHECKED_COMMIT` and `CHECKED_COMMIT_FULL` in `lib/landing/copy.ts` and `ref:` in `.github/workflows/ci.yml` together.
`test/ci.test.ts` keeps the three in step, and `test/cli-source.test.ts` fails where the files no longer say what the
page says.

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

`pnpm test` skips the tests that read the files of the command line unless `ZOYYA_CLI_DIR` names a checkout of
`sgnd/zoyya` at the commit that `CHECKED_COMMIT` starts. CI does that. To run them by hand:

```bash
git clone https://github.com/sgnd/zoyya.git zoyya-cli && git -C zoyya-cli checkout <commit of ci.yml>
ZOYYA_CLI_DIR=$PWD/zoyya-cli pnpm test
```

The folder `zoyya-cli/` is ignored by git, the tests, the linter and the type check.

`pnpm run check:build` reads a build, not the source: after `pnpm run build` it checks every built page, its headers and
its stylesheets against the Content-Security-Policy (`ZOYYA_BUILD_DIR=.open-next` for the Worker build). CI runs it.

## `/healthz`

`GET /healthz` answers `{"ok":true,"release":"<commit>"}` with `Cache-Control: no-store`. The site has no database, so
"healthy" means the Worker answers and says which build it is. The commit is `GITHUB_SHA`, which GitHub Actions sets in
every step; `next.config.ts` inlines it at build time, so the deploy workflow needs no change. A build outside CI says
`"release":"dev"`. After a deploy, compare it from outside with the commit of the tag.

## Deploy

`.github/workflows/deploy.yml` deploys from a `v*` tag on `main`, with the `CLOUDFLARE_API_TOKEN` secret and the
`CLOUDFLARE_ACCOUNT_ID` variable of the `production` environment. Every change reaches `main` through a pull request.
