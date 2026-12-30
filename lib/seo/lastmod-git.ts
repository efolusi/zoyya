import { execFileSync } from "node:child_process"
import { PAGES } from "../site/i18n"
import type { Dated } from "./lastmod"

/**
 * Build time only (next.config.ts): the files that hold the words of each page. The shared chrome and the
 * metadata are left out, so a change to the footer does not make every page look new.
 */
export function pageSources(page: Dated): string[] {
  // The pages below /docs: the catalogue, the words and guides, and the components that render them.
  if (page === "reference") return ["lib/docs", "components/site/docs", "app/(en)/en/docs/commands", "app/(en)/en/docs/errors", "app/(en)/en/docs/guides", "app/(id)/id/docs/commands", "app/(id)/id/docs/errors", "app/(id)/id/docs/guides"]
  const route = page === "home" ? "" : `${page}/`
  return [`components/site/pages/${page}.tsx`, `app/(en)/en/${route}page.tsx`, `app/(id)/id/${route}page.tsx`]
}

function git(args: string[], cwd: string): string {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim()
}

/**
 * The committer date of the last commit that changed a page's files, per page. Empty when there is no git
 * or the clone is shallow: a shallow clone dates every file to its one commit, which is not true.
 */
export function lastModifiedFromGit(cwd: string = process.cwd()): Partial<Record<Dated, string>> {
  try {
    if (git(["rev-parse", "--is-shallow-repository"], cwd) !== "false") return {}
    const dates: Partial<Record<Dated, string>> = {}
    for (const page of [...PAGES, "reference" as const]) {
      const date = git(["log", "-1", "--format=%cs", "--", ...pageSources(page)], cwd)
      if (/^\d{4}-\d{2}-\d{2}$/.test(date)) dates[page] = date
    }
    return dates
  } catch {
    return {}
  }
}
