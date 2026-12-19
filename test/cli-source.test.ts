import { existsSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { COPY, SESSION } from "../lib/landing/copy"
import { cliDir, haveCli, source } from "./cli-checkout"
import { FAQ_ROWS, GATE_STEP_WORDS, MISSING_ROWS, PLAN_ROWS, SYSTEMS, type Source } from "./facts"

// What the page says about the public repository, read from its files at the commit the page names.
// CI checks it out at that commit and sets ZOYYA_CLI_DIR (test/ci.test.ts keeps the two in step). On
// a machine with no checkout these are skipped, and test/copy.test.ts is what runs. Nothing from the
// checkout is run: the files are read as text.
const run = haveCli ? describe : describe.skip

/** The names in a folder of the checkout, sorted. */
const names = (path: string) => readdirSync(join(cliDir, path)).sort()

run("the page's claims about the public repository", () => {
  it("is a project skeleton: one entry point and its test, and no other source", () => {
    expect(names("cmd/zoyya")).toEqual(["main.go", "main_test.go"])
    // No package of code beside the entry point, no folder of rules, daemon or platform code.
    const folders = names(".").filter((name) => statSync(join(cliDir, name)).isDirectory() && name !== ".git")
    expect(folders).toEqual([".github", "cmd"])
    const goFiles: string[] = []
    const walk = (dir: string) => {
      for (const name of readdirSync(join(cliDir, dir))) {
        if (name === ".git") continue
        const path = join(dir, name)
        if (statSync(join(cliDir, path)).isDirectory()) walk(path)
        else if (name.endsWith(".go")) goFiles.push(path)
      }
    }
    walk(".")
    expect(goFiles.sort()).toEqual(["cmd/zoyya/main.go", "cmd/zoyya/main_test.go"])
  })

  it("prints one line and exits with code 1, whatever it is given", () => {
    const main = source("cmd/zoyya/main.go")
    expect(main).toContain('const notBuilt = "zoyya: not built yet\\n"')
    // `run` takes only the writer: it has no argument to read, so `--help` and anything else answer the same.
    expect(main).toMatch(/func run\(stderr io\.Writer\) int \{\s*fmt\.Fprint\(stderr, notBuilt\)\s*return 1\s*\}/)
    expect(main).toContain("func main() { os.Exit(run(os.Stderr)) }")
    expect(main).not.toMatch(/os\.Args|flag\./)
  })

  it("shows in the session the line the program prints, the exit code, and the clone address", () => {
    const out = SESSION.filter((line) => line.kind === "out").map((line) => line.text)
    expect(out).toContain("zoyya: not built yet")
    expect(source("cmd/zoyya/main.go")).toContain(`"${out.find((line) => line.startsWith("zoyya:"))}\\n"`)
    expect(out.at(-1)).toBe("1")
    expect(SESSION[0].text).toBe("git clone https://github.com/sgnd/zoyya.git")
  })

  it("builds with the command the session prints, into bin/zoyya", () => {
    const makefile = source("Makefile")
    const printed = SESSION.find((line) => line.kind === "out" && line.text.startsWith("go build"))?.text
    expect(printed).toBe("go build -mod=readonly -o bin/zoyya ./cmd/zoyya")
    expect(makefile).toMatch(/^build:\n\t\+?go build -mod=readonly -o bin\/zoyya \.\/cmd\/zoyya$/m)
    // `make build` is a target of the Makefile, and the gate the page names has these four steps.
    expect(makefile).toMatch(/^gate: fmt-check vet test build$/m)
    expect(makefile).toContain("gofmt -l .")
    expect(makefile).toContain("go vet ./...")
    expect(makefile).toContain("go test -race")
  })

  it("runs that gate on every change, in CI", () => {
    const ci = source(".github/workflows/ci.yml")
    expect(ci).toMatch(/pull_request:/)
    expect(ci).toMatch(/push:\s*\n\s*branches: \[main\]/)
    expect(ci).toContain("make gate")
  })

  it("is AGPL-3.0, with a commercial licence on request and a security policy with private reporting", () => {
    expect(source("LICENSE")).toMatch(/GNU AFFERO GENERAL PUBLIC LICENSE\s+Version 3/)
    expect(source("COMMERCIAL-LICENSE.md")).toContain("a commercial licence is available")
    const policy = source("SECURITY.md")
    expect(policy).toContain("GitHub's private reporting")
    expect(policy).toContain("Do not open a public issue")
    expect(COPY.en.today.exists.items[2].body).toContain("AGPL-3.0")
  })

  it("holds nothing paid and no release: no tag file, no release notes, no installer", () => {
    const top = names(".")
    for (const name of top) expect(name, name).not.toMatch(/^(CHANGELOG|RELEASE|install|Formula|goreleaser)/i)
    expect(existsSync(join(cliDir, ".goreleaser.yaml"))).toBe(false)
    expect(existsSync(join(cliDir, ".github/workflows/release.yml"))).toBe(false)
  })

  it("names the folder the page quotes", () => {
    expect(existsSync(join(cliDir, "cmd/zoyya"))).toBe(true)
    expect(COPY.en.today.exists.items[0].body).toContain("`cmd/zoyya`")
    expect(COPY.id.today.exists.items[0].body).toContain("`cmd/zoyya`")
    expect(source("go.mod")).toContain("module github.com/sgnd/zoyya")
  })

  // Each sentence of the page that describes the repository is held in test/facts.ts with the words
  // of the repository that say it. test/copy.test.ts holds the copy to those sentences word for word.
  const found = (src: Source) => source(src.file).replace(/\s+/g, " ").includes(src.text)

  it("finds the words of the README, SECURITY.md, COMMERCIAL-LICENSE.md or AGENTS.md behind every sentence of the plan", () => {
    for (const row of PLAN_ROWS) for (const src of row.source) expect(found(src), `${row.en.title}: ${src.file} says "${src.text}"`).toBe(true)
  })

  it("finds the words of the repository behind what is not built", () => {
    for (const row of MISSING_ROWS) for (const src of row.source) expect(found(src), `${row.en.title}: ${src.file} says "${src.text}"`).toBe(true)
  })

  it("finds the words of the repository behind the answers about the licence and about reporting", () => {
    for (const row of FAQ_ROWS) for (const src of row.source) expect(found(src), `${row.en.q}: ${src.file} says "${src.text}"`).toBe(true)
  })

  it("names the steps of the gate as the Makefile lists them, in the same order, in both languages", () => {
    const line = /^gate:\s*(.+)$/m.exec(source("Makefile"))?.[1] ?? ""
    const steps = line.trim().split(/\s+/)
    for (const lang of ["en", "id"] as const) {
      const words = steps.map((step) => {
        const word = GATE_STEP_WORDS[lang][step]
        expect(word, `the gate has a step "${step}" that the page has no word for`).toBeDefined()
        return word
      })
      const body = COPY[lang].today.exists.items[0].body
      expect(body, lang).toContain(`(${words.join(", ")})`)
    }
  })

  it("is for the three systems the page names: the README says Mac, Linux or Windows", () => {
    expect(source("README.md")).toContain("Mac, Linux or Windows")
    expect(SYSTEMS).toEqual(["macOS", "Linux", "Windows"])
  })
})
