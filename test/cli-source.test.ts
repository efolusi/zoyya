import { existsSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { COPY, SESSION } from "../lib/landing/copy"
import { cliDir, haveCli, source } from "./cli-checkout"
import { COMING_ROWS, FAQ_ROWS, PLAN_ROWS, SYSTEMS, WORKS_ROWS, type Source } from "./facts"

// What the page says about the public repository, read from its files at the commit the page names.
// CI checks it out at that commit and sets ZOYYA_CLI_DIR (test/ci.test.ts keeps the two in step). On
// a machine with no checkout these are skipped, and test/copy.test.ts is what runs. Nothing from the
// checkout is run: the files are read as text.
const run = haveCli ? describe : describe.skip

/** The names in a folder of the checkout, sorted. */
const names = (path: string) => readdirSync(join(cliDir, path)).sort()

run("the page's claims about the public repository", () => {
  it("opens its help at a terminal with the two lines the session shows, from the command table", () => {
    const help = source("internal/cli/help.go")
    const table = source("internal/cli/table.go").replace(/\s+/g, " ")
    const [usage, short] = SESSION.filter((line) => line.kind === "out").slice(-3, -1).map((line) => line.text)
    expect(help).toContain(`Usage: "${usage.replace(/^usage: /, "")}"`)
    expect(help).toContain('Short: groupShort[""]')
    expect(table).toContain(`"": "${short}"`)
    expect(SESSION.find((line) => line.key)?.text).toBe(short)
  })

  it("builds with the command the session prints, into bin/zoyya, and answers --help itself", () => {
    const makefile = source("Makefile")
    const printed = SESSION.find((line) => line.kind === "out" && line.text.startsWith("go build"))?.text
    expect(printed).toBe("go build -mod=readonly -o bin/zoyya ./cmd/zoyya")
    expect(makefile).toMatch(/^build:\n\t\+?go build -mod=readonly -o bin\/zoyya \.\/cmd\/zoyya$/m)
    expect(source("internal/cli/parse.go")).toContain(`name == "--help"`)
    expect(SESSION[0].text).toBe("git clone https://github.com/sgnd/zoyya.git")
  })

  it("runs the status and doctor commands today, and nothing that decides or lists connections", () => {
    const readme = source("README.md").replace(/\s+/g, " ")
    const today = /Only (.+?) run today/.exec(readme)?.[1] ?? ""
    const commands = [...today.matchAll(/`zoyya ([a-z ]+)`/g)].map((m) => m[1])
    expect(commands).toEqual(["version", "schema", "status", "doctor", "config show", "config get", "config set"])
    for (const command of ["rule create", "request allow", "connection list", "service install", "update"]) expect(commands).not.toContain(command)
  })

  it("is AGPL-3.0, with a commercial licence on request and a security policy with private reporting", () => {
    expect(source("LICENSE")).toMatch(/GNU AFFERO GENERAL PUBLIC LICENSE\s+Version 3/)
    expect(source("SECURITY.md")).toContain("Do not open a public issue")
  })

  it("holds no release: no tag file, no release notes, no installer, no release workflow", () => {
    for (const name of names(".")) expect(name, name).not.toMatch(/^(CHANGELOG|RELEASE|install|Formula|goreleaser)/i)
    expect(existsSync(join(cliDir, ".goreleaser.yaml"))).toBe(false)
    expect(names(".github/workflows")).toEqual(["ci.yml"])
  })

  it("names the service the page quotes", () => {
    expect(existsSync(join(cliDir, "cmd/zoyyad/main.go"))).toBe(true)
    expect(COPY.en.today.exists.items[0].body).toContain("`zoyyad`")
    expect(COPY.id.today.exists.items[0].body).toContain("`zoyyad`")
    expect(source("go.mod")).toContain("module github.com/sgnd/zoyya")
  })

  // Each sentence of the page that describes the repository is held in test/facts.ts with the words
  // of the repository that say it. test/copy.test.ts holds the copy to those sentences word for word.
  const found = (src: Source) => source(src.file).replace(/\s+/g, " ").includes(src.text)
  const rows: readonly { label: string; source: readonly Source[] }[] = [
    ...WORKS_ROWS.map((row) => ({ label: row.en.title, source: row.source })),
    ...COMING_ROWS.map((row) => ({ label: row.en.title, source: row.source })),
    ...PLAN_ROWS.map((row) => ({ label: row.en.title, source: row.source })),
    ...FAQ_ROWS.map((row) => ({ label: row.en.q, source: row.source })),
  ]

  it.each(rows.map((row) => [row.label, row] as const))("finds the words of the repository behind %s", (_label, row) => {
    for (const src of row.source) expect(found(src), `${row.label}: ${src.file} says "${src.text}"`).toBe(true)
  })

  it("is for the three systems the page names: the README says Mac, Linux or Windows", () => {
    expect(source("README.md")).toContain("Mac, Linux or Windows")
    expect(SYSTEMS).toEqual(["macOS", "Linux", "Windows"])
  })
})
