import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

/**
 * The command line, checked out by CI at the commit cli-version.json pins, so the tests that read its
 * files (test/cli-source.test.ts) run on every pull request. On a machine with no checkout they
 * are skipped, and test/cli-table.test.ts checks the pages against lib/cli/command-table.json alone.
 *
 * Only the CI workflow checks the command line out. The Deploy workflow runs `pnpm test` too and has
 * no checkout, so the guard that demands the checkout must not fire there: it asks for the name of
 * the workflow, not only for GitHub Actions. test/ci.test.ts ties CI_WORKFLOW to the `name:` line of
 * .github/workflows/ci.yml, so a rename of the workflow cannot silently turn the guard off.
 */
export const CI_WORKFLOW = "CI"

export const cliDir = process.env.ZOYYA_CLI_DIR ?? ""

export const haveCli = Boolean(cliDir && existsSync(join(cliDir, "cmd/zoyya/main.go")))

/** True only in the CI workflow, where the checkout must be there. */
export const mustHaveCli = process.env.GITHUB_ACTIONS === "true" && process.env.GITHUB_WORKFLOW === CI_WORKFLOW

/** One file of the command line, as text. */
export function source(file: string): string {
  return readFileSync(join(cliDir, file), "utf8")
}
