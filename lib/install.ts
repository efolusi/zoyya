/** The Linux install commands of the release the site pins, for the download page. */
import { RELEASE_DOWNLOAD, RELEASE_TAG } from "@/lib/addresses"
import type { Lang } from "@/lib/site/i18n"

const VERSION = RELEASE_TAG.replace(/^v/, "")

export const KINDS = ["deb", "rpm", "archive"] as const
export const ARCHES = ["amd64", "arm64"] as const
export type Kind = (typeof KINDS)[number]
export type Arch = (typeof ARCHES)[number]

/** The name of each way to install, as its tab on the download page shows it. */
export const KIND_NAME: Record<Kind, Record<Lang, string>> = {
  deb: { en: "Debian and Ubuntu", id: "Debian dan Ubuntu" },
  rpm: { en: "Fedora and RHEL", id: "Fedora dan RHEL" },
  archive: { en: "Any Linux", id: "Linux apa pun" },
}

/** The release file of one way to install, for one processor. */
export function fileOf(kind: Kind, arch: Arch): string {
  if (kind === "deb") return `zoyya_${VERSION}_${arch}.deb`
  if (kind === "rpm") return `zoyya-${VERSION}-1.${arch === "amd64" ? "x86_64" : "aarch64"}.rpm`
  return `zoyya_${VERSION}_linux_${arch}.tar.gz`
}

/** The release workflow that attests each package (sgnd/zoyya, .github/workflows/verify-release.yml checks the same). */
export const SIGNER_WORKFLOW = "sgnd/zoyya/.github/workflows/release.yml"

/**
 * The line beside every install block: the attestation check needs a tool the install does not bring, and the
 * sum check before it stands without it.
 */
export const ATTEST_NOTE: Record<Lang, string> = {
  en: "gh attestation verify needs the GitHub CLI (gh). Without it, skip that line: sha256sum has already compared the file with SHA256SUMS.",
  id: "gh attestation verify butuh GitHub CLI (gh). Tanpa gh, lewati baris itu: sha256sum sudah membandingkan file dengan SHA256SUMS.",
}

/** The link after that note, to how the GitHub CLI is installed (GH_CLI_URL). */
export const ATTEST_LINK: Record<Lang, string> = { en: "Install the GitHub CLI", id: "Pasang GitHub CLI" }

/**
 * The kernel series the sensor's tests run on in the CI of the command line (kernel-matrix in
 * .github/workflows/ci.yml), as the README of the release says (test/cli-source.test.ts holds both to these).
 */
export const TESTED_KERNELS = ["5.15", "6.1", "6.6", "6.12", "6.18"] as const

const kernels = (and: string, comma: string) => `${TESTED_KERNELS.slice(0, -1).join(", ")}${comma} ${and} ${TESTED_KERNELS.at(-1)}`

/** The sentence that says which kernels the sensor's tests run on, where the site names what the sensor needs. */
export const TESTED_ON: Record<Lang, string> = {
  en: `The sensor is tested on Linux ${kernels("and", "")}.`,
  id: `Sensornya diuji di Linux ${kernels("dan", ",")}.`,
}

/** The check of where a file was built: its attestation by the release workflow. Two rows, joined by a backslash. */
export function attestOf(file: string): string {
  return `gh attestation verify ${file} --repo sgnd/zoyya \\\n    --signer-workflow ${SIGNER_WORKFLOW}`
}

/**
 * The five steps of one tab: download the file and SHA256SUMS, check the sum, check where it was built,
 * install, start the service.
 * curl expands the braces itself (quoted, so every shell passes them through), and -O keeps the name of each file.
 */
export function linesOf(kind: Kind, arch: Arch): string[] {
  const file = fileOf(kind, arch)
  const get = `curl -LO "${RELEASE_DOWNLOAD}/{SHA256SUMS,${file}}"`
  const check = "sha256sum -c --ignore-missing SHA256SUMS"
  const attest = attestOf(file)
  if (kind === "deb") return [get, check, attest, `sudo apt install ./${file}`, "sudo zoyya service install"]
  if (kind === "rpm") return [get, check, attest, `sudo dnf install ./${file}`, "sudo zoyya service install"]
  const folder = file.replace(/\.tar\.gz$/, "")
  return [get, check, attest, `tar -xzf ${file} && cd ${folder}`, "sudo ./zoyya service install"]
}

/**
 * Every tab of the install block as Markdown, a heading and its commands for each way and processor. The page shows
 * one tab at a time, so its markup holds one; the Markdown copy of the page has no tabs and needs them all
 * (tools/markdown.mjs). The headings stand one level under the "Linux" heading of the card.
 */
export function installMarkdown(lang: Lang): string {
  return KINDS.flatMap((kind) =>
    ARCHES.map((arch) => `#### ${KIND_NAME[kind][lang]}, ${arch}\n\n\`\`\`\n${linesOf(kind, arch).map((line) => `$ ${line}`).join("\n")}\n\`\`\``),
  ).join("\n\n")
}
