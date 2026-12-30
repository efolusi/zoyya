/**
 * Every address of zoyya that a visitor can see or follow. Other files read from
 * here; none spells a host out. test/addresses.test.ts keeps every link of the
 * page on a host that answers.
 */
export const SITE_HOST = "zoyya.efolusi.com"
export const EFOLUSI_URL = "https://efolusi.com"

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
export const README_URL = `${REPO_URL}#readme`
/** The formats zoyya import reads, in the README of the command line. */
export const IMPORT_FORMATS_URL = `${REPO_URL}#export-and-import`
/** The release the site describes: the tag of the commit cli-version.json pins. */
export const RELEASE_TAG = "v0.4.3"
export const RELEASE_URL = `${REPO_URL}/releases/tag/${RELEASE_TAG}`
/** Where the files of that release download from. */
export const RELEASE_DOWNLOAD = `${REPO_URL}/releases/download/${RELEASE_TAG}`
