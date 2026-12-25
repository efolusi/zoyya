/** The Linux install commands of the release the site pins, for the download page. */
import { RELEASE_DOWNLOAD, RELEASE_TAG } from "@/lib/addresses"

const VERSION = RELEASE_TAG.replace(/^v/, "")

export const KINDS = ["deb", "rpm", "archive"] as const
export const ARCHES = ["amd64", "arm64"] as const
export type Kind = (typeof KINDS)[number]
export type Arch = (typeof ARCHES)[number]

/** The release file of one way to install, for one processor. */
export function fileOf(kind: Kind, arch: Arch): string {
  if (kind === "deb") return `zoyya_${VERSION}_${arch}.deb`
  if (kind === "rpm") return `zoyya-${VERSION}-1.${arch === "amd64" ? "x86_64" : "aarch64"}.rpm`
  return `zoyya_${VERSION}_linux_${arch}.tar.gz`
}

/** The release workflow that attests each package (sgnd/zoyya, .github/workflows/verify-release.yml checks the same). */
export const SIGNER_WORKFLOW = "sgnd/zoyya/.github/workflows/release.yml"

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
