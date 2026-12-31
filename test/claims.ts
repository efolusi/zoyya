/**
 * What the pages say zoyya does today, sentence by sentence, each with the words of the command line that
 * say it (sgnd/zoyya at the commit cli-version.json pins). The old one-page landing held the same kind of
 * list (test/facts.ts); the six pages bring it back.
 *
 * - test/pages.test.ts finds every English sentence that claims something zoyya does (sees, records, proves,
 *   checks, reads, decides, allows, denies, asks, blocks, tightens, loosens, writes, refuses, applies) and is
 *   not inside a block labelled Coming soon (`data-soon-block`), and fails unless the sentence is listed here.
 * - test/cli-source.test.ts finds each `source` text in the files of the pinned commit, so a claim the
 *   command line no longer makes cannot stay. CI runs it.
 *
 * A new or changed claim on a page fails until it is read against the command line and listed here. The
 * Indonesian pages say the same things (test/pages.test.ts holds the two languages to the same elements).
 */
export type Source = { file: string; text: string }

const README = (text: string): Source => ({ file: "README.md", text })
const HELP = (text: string): Source => ({ file: "internal/cli/help.go", text })
const SENSOR = README("see each outgoing connect over TCP and UDP")
const LOG_ROW = README("writes a log row with the account, the program, its parents")
const PROVEN = README("A program's path is shown as proven only when the file the kernel ran is the file at that path on the host")
const AUDIT_FIRST = README("Its audit row is written and on disk first")
const READ_TIER = HELP("It only looks. An agent may run it.")
const CHANGE_TIER = HELP("It can be undone, or it only tightens. An agent may run it.")
const PERSON_TIER = HELP("Only a person runs it. No flag opens it for an agent.")
const CHANGELOG = (text: string): Source => ({ file: "CHANGELOG.md", text })
const PRUNE = README("`zoyyad` prunes the log at start and every 5 minutes")
const RETENTION = README("older than the `retention` setting (default `30d`")
const CAP = README("while the log is over 1 GiB the oldest connections go first")
const POLKIT = README("with an admin's password each time")
const TYPED = README("asks for a typed code instead")
const AGENT_ABOVE = README("An AI agent among the processes above the caller, and a caller whose processes could not all be looked at, get `NEEDS_PERSON` before any check runs.")
const PERSON_ONLY = README("A person-tier command (`service stop`, `service uninstall`, a `config set` that loosens) runs only after a person's yes")
const DECIDED = CHANGELOG("holds each new outgoing TCP, UDP, ICMP and ICMPv6 flow until the rules decide it")
const DROPPED = README("A flow that a deny or ask rule matches is dropped")
const NAMES_RULE = CHANGELOG("A denied connection names the rule that denied it and that command.")
const SILENT_DENY = CHANGELOG("`silent-deny` blocks what no rule allows")
const BLOCK_ALL = CHANGELOG("`block-all` blocks everything but DNS and localhost, also what a rule allows.")
const ROLLBACK = CHANGELOG("unless the same command confirms it within 60 seconds")
const EXPORT_NEW = README("Writes the rules of this computer to a new file")

export const CLAIMS: Record<string, readonly Source[]> = {
  // home
  "Zoyya sees which program talks to which host and writes each connection down.": [SENSOR, LOG_ROW, README("Host names come from DNS answers only.")],
  "Sees every outgoing TCP and UDP connect on Linux, from the kernel": [SENSOR, README("On Linux `zoyyad` also runs the sensor: eBPF programs on the cgroup tree")],
  "An agent reads and tightens; only a person loosens": [READ_TIER, CHANGE_TIER, PERSON_TIER],
  "npm to github.com seen, logged": [SENSOR, LOG_ROW],
  "The sensor, in the kernel: the program proven": [PROVEN],
  "One file holds the rules, and every change to it is written down.": [README("in one `rules.toml` file"), AUDIT_FIRST],
  "The Zoyya sensor sees each connection at its source": [SENSOR],
  "Small eBPF programs on the kernel's cgroup hooks see every outgoing connect, and zoyyad writes one log row for each.": [SENSOR, LOG_ROW],
  "The program, proven": [PROVEN],
  "A path counts as proven only when the file the kernel ran is the file at that path.": [PROVEN],
  "Its parents are proven the same way.": [README("each parent is proven like the program")],
  "A hash of every program": [README("The row of a proven program also has the SHA-256 of its file")],
  "You can edit it by hand: zoyyad applies at once only what tightens and holds the rest for you.": [
    README("A hand edit applies only the parts known to tighten"),
    README("Every other part is held for a person"),
  ],
  "allow, deny, ask, hide or notify, with an end time when you want one: 5m, quit, logout, restart or never.": [
    { file: "internal/rules/types.go", text: 'var actionNames = [...]string{"", "allow", "deny", "ask", "hide", "notify"}' },
    { file: "internal/rules/expiry.go", text: 'case "logout":' },
  ],
  "An edit that fails its checks changes nothing.": [README("An edit that fails its checks changes nothing.")],
  "let it pass and log it": [{ file: "internal/config/help.go", text: "let it pass and log it" }],
  "The Zoyya audit record keeps every change": [AUDIT_FIRST, README("A change of what is in force that no command makes gets its audit row before it applies")],
  "A change that cannot be recorded is refused, and nothing is written.": [README("a change that cannot be recorded is refused and nothing is written")],
  "zoyyad checks the chain at each start and names the first row that was changed, removed, moved or cut off the end.": [
    README("`zoyyad` runs the same check at start"),
    README("names the first row that was changed, removed or moved, put in the middle, or cut off the end"),
  ],
  "checked at start": [README("`zoyyad` runs the same check at start")],
  "A hash chain": [README("Its audit is a hash chain")],
  "The log is a SQLite file in the state folder, readable by root only.": [README("The log is a SQLite database, `zoyya.db` in the state folder, readable by root only.")],
  "Plain text at a terminal, one JSON envelope when piped, so an agent reads the same facts you do.": [
    README("The output is plain text at a terminal and one JSON envelope when piped."),
  ],
  "The service that sees and records, and the commands that talk to it.": [SENSOR, LOG_ROW, README("talk to `zoyyad` over its local socket")],
  "The log stays on your machine, readable by root only, with a retention setting.": [
    README("readable by root only"),
    { file: "internal/config/settings.go", text: '{Name: "retention", Kind: KindSpan' },
  ],
  "An agent may read.": [READ_TIER],
  "Every command that loosens is for a person only, and no flag opens it for an agent.": [PERSON_TIER, README("a change not known to tighten is person tier")],
  "The sensor runs on Linux 5.9 and later with kernel BTF and cgroup v2.": [README("The sensor needs Linux 5.9 or later (the hook at a socket's close came in 5.9) with kernel BTF, cgroup v2")],
  "Zoyya works from a terminal and keeps its rules in one file.": [README("in one `rules.toml` file")],
  // pricing, compare
  "The Linux sensor and the audit record": [SENSOR, AUDIT_FIRST],
  "You want an agent to see and tighten the rules, and never to loosen them.": [READ_TIER, CHANGE_TIER, PERSON_TIER],
  // security
  "Zoyya security: an agent can help, never loosen": [CHANGE_TIER, PERSON_TIER],
  "zoyyad checks it for each call, against a caller it reads from the kernel.": [README("It checks the tier of each request itself, from the caller it reads and the tier table.")],
  "It can be undone, or it only tightens.": [CHANGE_TIER],
  "It turns off a check of Zoyya.": [HELP("It turns off a check of Zoyya. It needs a person's yes.")],
  "zoyyad reads the caller's account and process from the kernel, never from the request.": [
    README("It reads the caller's account and process from the kernel, never from the request."),
  ],
  "zoyyad reads a rule or config file only when root owns it and its folders, and no other account can write them.": [
    README("It reads a file only when root owns it and its folders and no other account can write them"),
  ],
  "A change is refused with RULE_CHANGED when the config file moved since a person confirmed it, or when it now needs more than it was given.": [
    README("refused with `RULE_CHANGED` when the file or the managed policy moved since a person confirmed it, or when it now needs more than it was given"),
  ],
  "Its audit row is on disk before the change applies.": [AUDIT_FIRST],
  "An account that may write the database, which only root may, can rewrite it unseen.": [README("an account that may write the database, which only root may, can add rows with correct hashes")],
  "A host name needs a lookup Zoyya sees": [README("Host names come from DNS answers only.")],
  "On a kernel that does not describe btrfs's types, no program on btrfs is proven, and zoyya doctor shows it as a fault with its fix.": [
    README("on a kernel that does not describe them no program on btrfs is proven, and `zoyya doctor` shows that line as a fault with its fix"),
  ],
  // docs, download
  "The mode, the profile, the rules in force, the log and who zoyyad takes you for.": [README("who `zoyyad` takes the caller for")],
  "/etc/zoyya/rules.toml holds a mode and a list of rules.": [README("The config store holds `rules.toml` and `config.toml` in `/etc/zoyya`"), { file: "internal/rules/doc.go", text: "A file holds an optional mode // and a list of [[rule]] tables" }],
  "One action: allow, deny, ask, hide or notify": [{ file: "internal/rules/types.go", text: 'var actionNames = [...]string{"", "allow", "deny", "ask", "hide", "notify"}' }],
  "zoyya doctor checks the service, its folders and what the sensor found, and gives a fix for each fault.": [
    README("`zoyya doctor` checks the socket folder, the daemon, the state folder"),
    README("gives a fix for each fault and lists what the sensor found on Linux"),
  ],
  "Ask any level of Zoyya for its next words with --help.": [HELP("for the next words of a command.")],
  "The connections Zoyya has seen, live.": [README("Lists the connections `zoyyad` recorded"), README("`--follow`")],
  "The record of every change, every answer of the person check and the reads by AI agents.": [CHANGELOG("a hash-chained audit of every change, every answer of the person check, and the reads by AI agents")],
  "Walks the hash chain of the audit and names the first row that does not fit.": [README("Walks the hash chain of the audit"), README("with the first row that does not")],
  "How long the log keeps connections: 30 days by default.": [RETENTION],
  "zoyyad prunes at start and every 5 minutes, and keeps the log under 1 GiB.": [PRUNE, CAP],
  "Needs a person's yes: an admin's password through polkit, or a code typed at the terminal where polkit cannot ask.": [PERSON_ONLY, POLKIT, TYPED],
  "A caller with an AI agent above it is refused.": [AGENT_ABOVE],
  // stated more precisely on 2026-12-30: the version polkit needs depends on where the install puts the action
  "polkit asks for an admin's password before a change that loosens.": [PERSON_ONLY, POLKIT],
  "Without it, Zoyya asks for a typed code.": [TYPED],
  "The deb and rpm need polkit 125 or newer; an install from the archive or from source needs 126 or newer, which reads the action it puts in /usr/local.": [
    README("With polkit 125 or newer, `zoyyad` asks polkit"),
    README("the archive install puts it in `/usr/local/share/polkit-1/actions`, which polkit reads from version 126"),
    { file: "internal/service/unit.go", text: 'LocalPolicy = "/usr/local/share/polkit-1/actions/" + presence.PolicyFile' },
  ],
  "No flag stands in for either.": [PERSON_TIER, { file: "internal/daemon/identity.go", text: "in their own terminal; no flag lifts this stop" }],
  "It refuses a folder that another account could change, so the chmod line closes yours.": [README("It refuses an archive whose folder, or a folder above it, another account could change")],
  // home, compare, security
  "A log that prunes itself": [PRUNE],
  "zoyyad prunes the log at start and every 5 minutes, by your retention setting (default 30 days) and a 1 GiB cap.": [PRUNE, RETENTION, CAP],
  "Stopping or removing the service, or a setting that loosens, needs an admin's password through polkit, or a code typed at the terminal where polkit cannot ask.": [PERSON_ONLY, POLKIT, TYPED],
  "A caller with an AI agent above it is refused before any check runs.": [AGENT_ABOVE],
  "A setting that Zoyya does not apply yet is marked not in force, and config set refuses it, so nothing is stored that does nothing.": [
    CHANGELOG("**`config set` refuses settings that are not built:**"),
    CHANGELOG("**Stored settings that are not in force are marked:**"),
  ],
  "Where polkit cannot ask, a program that can type into your terminal can answer the code.": [README("This is weaker than a password: a program that can type into that terminal can answer it.")],
  "zoyyad asks the person to confirm it each time: an admin's password in polkit's prompt, or a code typed on the terminal.": [
    HELP("zoyyad asks the person to confirm it each time: an admin's password in polkit's prompt, or a code typed on the terminal."),
  ],
  // blocking, the rule commands, export and import
  "Rules in one file you can read decide each connection.": [README("in one `rules.toml` file"), DECIDED],
  "Spotify denied by a rule": [DROPPED, NAMES_RULE],
  "The Zoyya promise: every program, every host, every port, written down and decided by your rules.": [SENSOR, LOG_ROW, DECIDED],
  "allow, deny, ask, hide or notify, with an end time when you want one: 5m, 2h or 1d12h.": [
    { file: "internal/rules/types.go", text: 'var actionNames = [...]string{"", "allow", "deny", "ask", "hide", "notify"}' },
    README("`--expires 5m` (or `2h`, `1d12h`"),
  ],
  "A denied connection names the rule that denied it.": [NAMES_RULE],
  "An ask rule holds its connections back like a deny.": [DROPPED, README("it holds a flow back as a deny")],
  "zoyya export writes your rules to a new file.": [EXPORT_NEW, CHANGELOG("export writes your rules to a new file")],
  "block it and log it": [{ file: "internal/config/help.go", text: "block it and log it" }],
  "block everything but DNS and localhost; goes back to the mode before after 60 seconds unless you confirm": [BLOCK_ALL, ROLLBACK],
  "Allows or denies each connection by your rules": [DECIDED, DROPPED, SILENT_DENY],
  "Blocks what no rule allows.": [SILENT_DENY],
  "block-all blocks everything but DNS and localhost, and goes back to the mode before after 60 seconds unless the same command confirms it.": [BLOCK_ALL, ROLLBACK],
  "Writes your rules to a new file.": [EXPORT_NEW],
  "It never writes over a file.": [README("It never writes over a file.")],
}

/** Sentences that use one of the words but claim nothing zoyya does today, each with the reason. */
export const NOT_CLAIMS: Record<string, string> = {
  "Which systems does Zoyya run on?": "a question",
  "Rules, profiles and blocklists in the app": "a fact of another firewall, on the compare page",
  "Allows or denies each connection": "a fact of the other firewalls, on the compare page",
  "Blocking": "the name of a row of the comparison",
  "read": "the name of a tier",
  "Build Zoyya into a closed product, or work where AGPL is not allowed: a commercial licence is there for that.": "the licence, not a function",
  "silent-allow": "the name of a mode, printed by the command line",
  "silent-deny": "the name of a mode, printed by the command line",
  "block-all": "the name of a mode, printed by the command line",
  "Denied, failed": "the meaning of an exit code",
}
