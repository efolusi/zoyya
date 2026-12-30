/**
 * Every address of zoyya that a visitor can see or follow. Other files read from
 * here; none spells a host out. test/addresses.test.ts keeps every link of the
 * page on a host that answers.
 */
export const SITE_HOST = "zoyya.efolusi.com"
export const EFOLUSI_URL = "https://efolusi.com"
/** Where a person writes for help, the same on every Efolusi product site. */
export const CONTACT_EMAIL = "hi@efolusi.com"

/** Efolusi documents that apply to every product, zoyya included. One per language. */
export const PLATFORM_TERMS_URL: Record<"en" | "id", string> = {
  en: `${EFOLUSI_URL}/en/terms`,
  id: `${EFOLUSI_URL}/id/terms`,
}
export const PLATFORM_PRIVACY_URL: Record<"en" | "id", string> = {
  en: `${EFOLUSI_URL}/en/privacy`,
  id: `${EFOLUSI_URL}/id/privacy`,
}

/** Where the command line lives. */
export const REPO_URL = "https://github.com/sgnd/zoyya"
export const ISSUES_URL = `${REPO_URL}/issues`
export const LICENSE_URL = `${REPO_URL}/blob/main/LICENSE`
export const SECURITY_URL = `${REPO_URL}/blob/main/SECURITY.md`
export const COMMERCIAL_LICENSE_URL = `${REPO_URL}/blob/main/COMMERCIAL_LICENSE.md`
/** The release the site describes: the tag of the commit cli-version.json pins. */
export const RELEASE_TAG = "v0.4.3"
/** The README of that release, so it describes the same version as the site, whatever main holds later. */
export const README_URL = `${REPO_URL}/blob/${RELEASE_TAG}/README.md`
/** The formats zoyya import reads, in the README of the command line. */
export const IMPORT_FORMATS_URL = `${README_URL}#export-and-import`
export const RELEASE_URL = `${REPO_URL}/releases/tag/${RELEASE_TAG}`
/** The release history: every release with its notes, and the changelog of the release the site offers. */
export const RELEASES_URL = `${REPO_URL}/releases`
export const CHANGELOG_URL = `${REPO_URL}/blob/${RELEASE_TAG}/CHANGELOG.md`
/** How to install the GitHub CLI on Linux: the optional check of where a package was built needs it. */
export const GH_CLI_URL = "https://github.com/cli/cli/blob/trunk/docs/install_linux.md"
/** Where the files of that release download from. */
export const RELEASE_DOWNLOAD = `${REPO_URL}/releases/download/${RELEASE_TAG}`
