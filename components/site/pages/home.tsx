import { Art } from "../art"
import { tr } from "../chrome"
import { I } from "../icon"
import { Brand, Btn, Ready, SOON, Soon, Win } from "../parts"
import { pathOf, type Lang } from "@/lib/site/i18n"
import { homeHelp, OUTPUT } from "@/lib/cli/table"
import { IMPORT_FORMATS_URL, REPO_URL } from "@/lib/addresses"
import { ATTEST_NOTE, linesOf, TESTED_ON } from "@/lib/install"
import { BrandMark } from "@/components/shared/brand-mark"

/**
 * The four labels of the hero picture. What works today (the connection seen, the program proven, the row
 * logged, the denial by a rule) is drawn as working; the question is labelled Coming soon. On a phone the
 * Coming soon label stays, smaller, on the picture (site.css); the others give way to the drawing.
 */
function HeroChips({ lang }: { lang: Lang }) {
  const t = tr(lang)
  const Tag = "span"
  const cls = (where: string, name: string, soon = false) => `chip ${where} chip--${name}${soon ? " has-soon" : ""}`
  return (
    <>
      <Tag className={cls("left", "seen")} data-chip="seen">
        <I name="circle-check" size={14} />
        <b>npm</b> {t("to github.com", "ke github.com")} <span className="v v-allow">{t("seen, logged", "terlihat, tercatat")}</span>
      </Tag>
      <Tag className={cls("up", "ask", true)} data-chip="ask" data-soon-block="">
        <span className="chip-row">
          <I name="circle-help" size={14} />
          <b>Codex</b> <span className="chip-to">{t("to a new host", "ke host baru")}</span> <span className="v v-ask">{t("asks you", "bertanya")}</span>
        </span>
        <Soon lang={lang} />
      </Tag>
      <Tag className={cls("right", "deny")} data-chip="deny">
        <I name="ban" size={14} />
        <b>Spotify</b> <span className="v v-deny">{t("denied by a rule", "ditolak aturan")}</span>
      </Tag>
      <Tag className={cls("down", "sensor")} data-chip="sensor">
        <I name="cpu" size={14} />
        {t("The sensor, in the kernel: the program proven", "Sensor di kernel: programnya terbukti")}
      </Tag>
    </>
  )
}

export function HomePage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <>
      <section className="hero" data-enter="">
        <div className="wrap grid">
          <div className="hero-copy hero-text">
            <h1 className="t-display">{t("The per-program firewall for you and your AI agents", "Firewall per program untuk Anda dan agen AI Anda")}</h1>
            <p className="t-lead enter">
              {t(
                "Zoyya sees which program talks to which host and writes each connection down. From the command line, on your own Linux computer. Rules in one file you can read decide each connection. Asking you: Coming soon.",
                "Zoyya melihat program mana yang berbicara dengan host mana dan mencatat setiap sambungannya. Dari command line, di komputer Linux Anda sendiri. Aturan dalam satu file yang bisa Anda baca memutuskan setiap sambungan. Bertanya kepada Anda: Segera hadir.",
              )}
            </p>
            <div className="actions enter">
              <Btn href={pathOf(lang, "download")} icon="download" kind="primary">
                {t("Get Zoyya", "Dapatkan Zoyya")}
              </Btn>
              <Btn href={pathOf(lang, "docs")} icon="book-open" kind="secondary">
                {t("Read the docs", "Baca dokumentasi")}
              </Btn>
            </div>
            <div className="facts enter">
              <div>
                <I name="cpu" size={18} />
                {t("Sees every outgoing TCP and UDP connect on Linux, from the kernel", "Melihat setiap sambungan keluar TCP dan UDP di Linux, dari kernel")}
              </div>
              <div>
                <I name="bot" size={18} />
                {t("An agent reads and tightens; only a person loosens", "Agen membaca dan mengetatkan; hanya manusia yang melonggarkan")}
              </div>
              <div>
                <I name="github" size={18} />
                {t("Open source under AGPL-3.0", "Sumber terbuka di bawah AGPL-3.0")}
              </div>
            </div>
          </div>
          <div className="stage enter-art" id="world">
            <div className="stage-note">
              <BrandMark size={24} />
              {t("One gate for every connection", "Satu gerbang untuk setiap sambungan")}{" "}
              <Ready>{t("Linux sensor", "Sensor Linux")}</Ready>
            </div>
            <div className="world flow">
              <Art
                name="hero"
                label={t(
                  "A Linux computer with three programs: npm, an AI agent and a terminal. Below them the kernel layer, where the Zoyya sensor sees each connection. npm's connection passes the Zoyya gate to github.com and is written to the log. A bar at the gate denies the third program by a rule. The agent's question at the gate: Coming soon.",
                  "Komputer Linux dengan tiga program: npm, agen AI, dan terminal. Di bawahnya lapisan kernel, tempat sensor Zoyya melihat setiap sambungan. Sambungan npm melewati gerbang Zoyya ke github.com dan dicatat di log. Palang di gerbang menolak program ketiga karena sebuah aturan. Pertanyaan agen di gerbang: Segera hadir.",
                )}
              >
                <HeroChips lang={lang} />
              </Art>
            </div>
          </div>
        </div>
      </section>

      <section className="agents" id="agents">
        <div className="wrap grid">
          <div className="agents-copy" data-soon-block="">
            <h2 className="t-h2">
              {t("Zoyya knows the AI agent behind each call", "Zoyya mengenali agen AI di balik setiap panggilan")} <Soon lang={lang} />
            </h2>
            <p className="t-lead">
              {t(
                "It reads the caller's account and process from the kernel, never from the request. A request can say it comes from an agent; it cannot say it is a person.",
                "Zoyya membaca akun dan proses pemanggil dari kernel, tidak pernah dari permintaannya. Permintaan bisa menyebut dirinya dari agen; permintaan tidak bisa menyebut dirinya manusia.",
              )}
            </p>
          </div>
          <div className="agent-panel" data-ui="">
            {(
              [
                ["claude-code", "Claude Code"],
                ["codex", "Codex"],
                ["cursor", "Cursor"],
                ["gemini", "Gemini CLI"],
              ] as const
            ).map(([file, name]) => (
              <div className="agent-tile" key={file}>
                <span className="logo-chip">
                  <Brand name={file} title={name} size={36} named />
                </span>
                <b>{name}</b>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="statement" id="promise" data-moment="letters-assemble" data-moment-opts='{"spread": 1}'>
        <div className="wrap">
          <h2 className="mo-la__type">{t("See it before it leaves.", "Lihat sebelum keluar.")}</h2>
          <p className="mo-la__sub">
            {t(
              "The Zoyya promise: every program, every host, every port, written down and decided by your rules. Asking you: Coming soon.",
              "Janji Zoyya: setiap program, setiap host, setiap port, tercatat dan diputuskan oleh aturan Anda. Bertanya kepada Anda: Segera hadir.",
            )}
          </p>
        </div>
      </section>

      <section className="sec sunken" id="sensor">
        <div className="wrap grid split">
          <div className="copy-col">
            <h2 className="t-h2">{t("The Zoyya sensor sees each connection at its source", "Sensor Zoyya melihat setiap sambungan dari sumbernya")}</h2>
            <p className="t-lead">
              {t(
                "Small eBPF programs on the kernel's cgroup hooks see every outgoing connect, and zoyyad writes one log row for each.",
                "Program eBPF kecil di kait cgroup kernel melihat setiap sambungan keluar, dan zoyyad menulis satu baris log untuk masing-masing.",
              )}
            </p>
            <ul className="points">
              <li>
                <span className="disc">
                  <I name="network" size={20} />
                </span>
                <div>
                  <b>{t("TCP and UDP, IPv4 and IPv6", "TCP dan UDP, IPv4 dan IPv6")}</b>
                  <span>
                    {t(
                      "The account, the program, the address, the port and the protocol of every connect and every UDP send.",
                      "Akun, program, alamat, port, dan protokol dari setiap sambungan dan setiap pengiriman UDP.",
                    )}
                  </span>
                </div>
              </li>
              <li>
                <span className="disc">
                  <I name="fingerprint" size={20} />
                </span>
                <div>
                  <b>{t("The program, proven", "Programnya, terbukti")}</b>
                  <span>
                    {t(
                      "A path counts as proven only when the file the kernel ran is the file at that path. Its parents are proven the same way.",
                      "Sebuah jalur dianggap terbukti hanya jika file yang dijalankan kernel adalah file di jalur itu. Proses induknya dibuktikan dengan cara yang sama.",
                    )}
                  </span>
                </div>
              </li>
              <li>
                <span className="disc">
                  <I name="hash" size={20} />
                </span>
                <div>
                  <b>{t("A hash of every program", "Hash dari setiap program")}</b>
                  <span>{t("A renamed or replaced program is a different program.", "Program yang diganti nama atau diganti isinya adalah program yang berbeda.")}</span>
                </div>
              </li>
            </ul>
            <div className="badges">
              <Ready>{t("Linux 5.9 and later", "Linux 5.9 dan yang lebih baru")}</Ready>
              <Soon lang={lang} text={`macOS: ${SOON[lang]}`} />
              <Soon lang={lang} text={`Windows: ${SOON[lang]}`} />
            </div>
          </div>
          <div className="vis-col">
            <div className="pic flow" id="sensor-pic">
              <Art
                name="sensor"
                label={t(
                  "Nine programs on a computer, among them browsers, package managers, agents and terminals. Under them the kernel layer, with a sensor hook for each row. Every connection leaves in one neutral line and ends in the log, one row for each: the sensor only sees and records.",
                  "Sembilan program di sebuah komputer, di antaranya browser, pengelola paket, agen, dan terminal. Di bawahnya lapisan kernel, dengan kait sensor untuk setiap baris. Setiap sambungan keluar dalam satu garis netral dan berakhir di log, satu baris untuk masing-masing: sensor hanya melihat dan mencatat.",
                )}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="sec" id="rules">
        <div className="wrap grid split">
          <div className="copy-col">
            <h2 className="t-h2">{t("One Zoyya rule file, readable and fit for git", "Satu file aturan Zoyya, mudah dibaca dan cocok untuk git")}</h2>
            <div className="badges">
              <Ready>{t("Available", "Tersedia")}</Ready>
            </div>
            <p className="t-lead">
              {t(
                "Rules by program, host, port and protocol live in rules.toml. You can edit it by hand: zoyyad applies at once only what tightens and holds the rest for you.",
                "Aturan per program, host, port, dan protokol ada di rules.toml. Anda bisa menyuntingnya dengan tangan: zoyyad langsung menerapkan hanya yang mengetatkan dan menahan sisanya untuk Anda.",
              )}
            </p>
            <ul className="points">
              <li>
                <span className="disc">
                  <I name="file-text" size={20} />
                </span>
                <div>
                  <b>{t("Five actions", "Lima tindakan")}</b>
                  <span>
                    {t(
                      "allow, deny, ask, hide or notify, with an end time when you want one: 5m, 2h or 1d12h. An ask rule holds its connections back like a deny. The ask mode, which asks you, is Coming soon; until then silent-allow stays in force.",
                      "allow, deny, ask, hide, atau notify, dengan waktu berakhir bila Anda mau: 5m, 2h, atau 1d12h. Aturan ask menahan sambungannya seperti deny. Mode ask, yang bertanya kepada Anda, segera hadir; sampai saat itu silent-allow tetap berlaku.",
                    )}
                  </span>
                </div>
              </li>
              <li>
                <span className="disc">
                  <I name="terminal" size={20} />
                </span>
                <div>
                  <b>{t("Rule commands with their undo", "Perintah aturan beserta pembatalannya")}</b>
                  <span>
                    {t(
                      "rule create, rule edit and rule remove each print the command that undoes the change. A denied connection names the rule that denied it.",
                      "rule create, rule edit, dan rule remove masing-masing mencetak perintah yang membatalkan perubahannya. Sambungan yang ditolak menyebut aturan yang menolaknya.",
                    )}
                  </span>
                </div>
              </li>
              <li>
                <span className="disc">
                  <I name="download" size={20} />
                </span>
                <div>
                  <b>{t("Export and import", "Ekspor dan impor")}</b>
                  <span>
                    {t(
                      "zoyya export writes your rules to a new file. zoyya import adds the rules of a Zoyya file or rules exported from other firewalls, and skips and names a rule it cannot hold as it was meant.",
                      "zoyya export menulis aturan Anda ke file baru. zoyya import menambahkan aturan dari file Zoyya atau aturan yang diekspor dari firewall lain, lalu melewati dan menyebut aturan yang tidak bisa dipegangnya sesuai maksud aslinya.",
                    )}{" "}
                    <a className="link" href={IMPORT_FORMATS_URL}>
                      {t("See the formats it reads", "Lihat format yang dibacanya")}
                    </a>
                  </span>
                </div>
              </li>
              <li>
                <span className="disc">
                  <I name="refresh-cw" size={20} />
                </span>
                <div>
                  <b>{t("A last good copy", "Salinan baik terakhir")}</b>
                  <span>
                    {t(
                      "An edit that fails its checks changes nothing. zoyyad keeps the last good copy of each file.",
                      "Perubahan yang gagal diperiksa tidak mengubah apa pun. zoyyad menyimpan salinan baik terakhir dari setiap file.",
                    )}
                  </span>
                </div>
              </li>
            </ul>
          </div>
          <div className="vis-col stack">
            <Win lang={lang} icon="file" name="/etc/zoyya/rules.toml" copy="rules-file">
              <pre id="rules-file" data-rules="">
                <span className="c">mode</span> = <span className="g">&quot;silent-deny&quot;</span>
                {"\n\n"}
                <span className="p">[[rule]]</span>
                {"\n"}
                <span className="c">program</span> = <span className="g">&quot;/usr/bin/curl&quot;</span>
                {"\n"}
                <span className="c">host</span> = <span className="g">&quot;*.github.com&quot;</span>
                {"\n"}
                <span className="c">port</span> = <span className="y">443</span>
                {"\n"}
                <span className="c">action</span> = <span className="g">&quot;allow&quot;</span>
                {"\n\n"}
                <span className="p">[[rule]]</span>
                {"\n"}
                <span className="c">program</span> = <span className="g">&quot;/usr/bin/curl&quot;</span>
                {"\n"}
                <span className="c">host</span> = <span className="g">&quot;tracker.example&quot;</span>
                {"\n"}
                <span className="c">action</span> = <span className="g">&quot;deny&quot;</span>
              </pre>
            </Win>
            <div className="modes" data-ui="" role="list" aria-label={t("The four modes of zoyya config set mode", "Empat mode dari zoyya config set mode")}>
              {(
                [
                  ["eye", "silent-allow", "let it pass and log it", "diteruskan dan dicatat", true],
                  ["ban", "silent-deny", "block it and log it", "diblokir dan dicatat", true],
                  ["circle-help", "ask", "hold it and ask you", "ditahan dan Anda ditanya", false],
                  [
                    "lock",
                    "block-all",
                    "block everything but DNS and localhost; goes back to the mode before after 60 seconds unless you confirm",
                    "blokir semua kecuali DNS dan localhost; kembali ke mode sebelumnya setelah 60 detik kecuali Anda mengonfirmasi",
                    true,
                  ],
                ] as const
              ).map(([icon, mode, en, id, ready]) => (
                <div className="mode" role="listitem" key={mode} data-mode={mode} data-soon-block={ready ? undefined : ""}>
                  <span className="disc">
                    <I name={icon} size={18} />
                  </span>
                  <div>
                    <b>{mode}</b>
                    <span>{t(en, id)}</span>
                  </div>
                  {ready ? <Ready>{t("Available", "Tersedia")}</Ready> : <Soon lang={lang} />}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="sec run" id="run" data-moment="iris-opens" data-moment-opts='{"from": "base"}' data-soon-block="">
        <div className="wrap grid split">
          <div className="copy-col">
            <h2 className="t-h2">
              {t("zoyya run lets a command reach only the hosts you name", "zoyya run membuat perintah hanya bisa menjangkau host yang Anda sebut")} <Soon lang={lang} />
            </h2>
            <p className="t-lead">
              {t(
                "Run an AI agent, a build or an install script with a way out to the hosts you list, and to nothing else.",
                "Jalankan agen AI, proses build, atau skrip pemasangan dengan jalan keluar hanya ke host yang Anda daftarkan.",
              )}
            </p>
            <ul className="points">
              <li>
                <span className="disc">
                  <I name="terminal" size={20} />
                </span>
                <div>
                  <b>{t("Its own fence", "Pagarnya sendiri")}</b>
                  <span>{t("On Linux the command runs in its own cgroup with its own allow list.", "Di Linux perintah berjalan di cgroup-nya sendiri dengan daftar izinnya sendiri.")}</span>
                </div>
              </li>
              <li>
                <span className="disc">
                  <I name="user" size={20} />
                </span>
                <div>
                  <b>{t("A person widens it", "Manusia yang melebarkannya")}</b>
                  <span>
                    {t(
                      "An agent may run it. When --allow names a host a rule denies or asks for, only a person runs it.",
                      "Agen boleh menjalankannya. Jika --allow menyebut host yang ditolak atau ditanyakan oleh aturan, hanya manusia yang menjalankannya.",
                    )}
                  </span>
                </div>
              </li>
            </ul>
          </div>
          <div className="vis-col stack">
            <div className="pic flow" id="run-pic">
              <Art
                name="run"
                label={t(
                  "A laptop inside a low fence with one gap. Through the gap a single path reaches github.com; two other paths stop at the fence, and a second server and a globe stay out of reach. zoyya run: Coming soon.",
                  "Laptop di dalam pagar rendah dengan satu celah. Melalui celah itu satu jalur mencapai github.com; dua jalur lain berhenti di pagar, dan server kedua serta sebuah globe tetap tak terjangkau. zoyya run: Segera hadir.",
                )}
              >
                <span className="chip right chip--host" data-chip="host">
                  <I name="globe" size={14} />
                  <b>github.com</b>
                </span>
              </Art>
            </div>
            <Win lang={lang} icon="terminal" name={t("Terminal", "Terminal")} copy="run-cmd">
              <pre id="run-cmd" data-cmd="run" data-state="soon">
                <span className="p">$</span> zoyya run --allow github.com -- npm install
              </pre>
            </Win>
          </div>
        </div>
      </section>

      <section className="sec sunken" id="record">
        <div className="wrap grid split">
          <div className="copy-col">
            <h2 className="t-h2">{t("The Zoyya audit record keeps every change", "Catatan audit Zoyya menyimpan setiap perubahan")}</h2>
            <p className="t-lead">
              {t(
                "A change to rules, lists or settings gets its audit row on disk first. A change that cannot be recorded is refused, and nothing is written.",
                "Perubahan pada aturan, daftar, atau pengaturan mendapat baris auditnya di disk lebih dulu. Perubahan yang tidak bisa dicatat ditolak, dan tidak ada yang ditulis.",
              )}
            </p>
            <ul className="points">
              <li>
                <span className="disc">
                  <I name="link" size={20} />
                </span>
                <div>
                  <b>{t("A hash chain", "Rantai hash")}</b>
                  <span>
                    {t(
                      "zoyyad checks the chain at each start and names the first row that was changed, removed, moved or cut off the end.",
                      "zoyyad memeriksa rantainya setiap kali mulai dan menyebut baris pertama yang diubah, dihapus, dipindah, atau terpotong dari ujungnya.",
                    )}
                  </span>
                </div>
              </li>
              <li>
                <span className="disc">
                  <I name="hard-drive" size={20} />
                </span>
                <div>
                  <b>{t("On your machine only", "Hanya di mesin Anda")}</b>
                  <span>
                    {t(
                      "The log is a SQLite file in the state folder, readable by root only. Nothing is sent anywhere.",
                      "Log adalah file SQLite di folder status, hanya bisa dibaca root. Tidak ada yang dikirim ke mana pun.",
                    )}
                  </span>
                </div>
              </li>
              <li>
                <span className="disc">
                  <I name="clock" size={20} />
                </span>
                <div>
                  <b>{t("A log that prunes itself", "Log yang memangkas dirinya sendiri")}</b>
                  <span>
                    {t(
                      "zoyyad prunes the log at start and every 5 minutes, by your retention setting (default 30 days) and a 1 GiB cap. The audit stays at least a year.",
                      "zoyyad memangkas log saat mulai dan setiap 5 menit, sesuai pengaturan masa simpan Anda (bawaan 30 hari) dan batas 1 GiB. Audit disimpan paling sedikit setahun.",
                    )}
                  </span>
                </div>
              </li>
              <li>
                <span className="disc">
                  <I name="circle-alert" size={20} />
                </span>
                <div>
                  <b>{t("Its limit, said plainly", "Batasnya, dikatakan terus terang")}</b>
                  <span>
                    {t(
                      "The chain has no key: it finds a careless edit or a damaged disk, not root rewriting the file.",
                      "Rantainya tidak memakai kunci: rantai ini menemukan perubahan yang ceroboh atau disk yang rusak, bukan root yang menulis ulang file-nya.",
                    )}{" "}
                    <a className="link" href={pathOf(lang, "security", "limits")}>
                      {t("Read the limits", "Baca batasannya")}
                    </a>
                  </span>
                </div>
              </li>
            </ul>
          </div>
          <div className="vis-col">
            <div className="pic">
              <Art
                name="record"
                label={t(
                  "Five audit rows stepping up, each linked to the one before by its hash, the newest in olive, beside the rule file whose changes they record.",
                  "Lima baris audit yang naik bertingkat, masing-masing terkait ke baris sebelumnya lewat hash-nya, yang terbaru berwarna zaitun, di samping file aturan yang perubahannya dicatat.",
                )}
              >
                <span className="chip up chip--audit" data-chip="audit">
                  <I name="shield-check" size={14} />
                  <b>{t("checked at start", "diperiksa saat mulai")}</b>
                </span>
              </Art>
            </div>
          </div>
        </div>
      </section>

      <section className="sec" id="commands">
        <div className="wrap grid split">
          <div className="copy-col">
            <h2 className="t-h2">{t("The Zoyya command line speaks to people and to agents", "Command line Zoyya berbicara kepada manusia dan agen")}</h2>
            <p className="t-lead">
              {t(
                "One grammar, zoyya NOUN VERB. Plain text at a terminal, one JSON envelope when piped, so an agent reads the same facts you do.",
                "Satu tata bahasa, zoyya NOUN VERB. Teks biasa di terminal, satu amplop JSON saat disalurkan, sehingga agen membaca fakta yang sama dengan Anda.",
              )}
            </p>
            <Win lang={lang} icon="code" name={t("zoyya version, piped", "zoyya version, disalurkan")} className="envelope">
              <pre data-output="zoyya version, piped">{OUTPUT["zoyya version, piped"]}</pre>
            </Win>
          </div>
          <div className="vis-col">
            <Win lang={lang} icon="terminal" name="zoyya --help" copy="help-cmd" className="term-help">
              <pre data-help="">
                <span className="p">$</span> <span id="help-cmd">zoyya --help</span>
                {"\n"}
                {homeHelp(SOON[lang]).map((line, index) =>
                  line.kind === "head" ? (
                    <span key={index}>
                      <span className="h">{line.text}</span>
                      {"\n"}
                    </span>
                  ) : (
                    <span key={index}>
                      {line.text}
                      {"\n"}
                    </span>
                  ),
                )}
              </pre>
            </Win>
          </div>
        </div>
      </section>

      <section className="sec sunken" id="family">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("Zoyya on every device you own", "Zoyya di setiap perangkat Anda")}</h2>
            <p className="t-lead">
              {t(
                "The command line and its service are free and open source. The apps and the cloud are the paid plan, on the same engine: Coming soon.",
                "Command line dan layanannya gratis dan bersumber terbuka. Aplikasi dan cloud adalah paket berbayar, di atas mesin yang sama: Segera hadir.",
              )}
            </p>
          </div>
          <div className="grid sec-body family-grid">
            <div className="family-cards">
              {(
                [
                  [
                    "terminal",
                    ["Command line and zoyyad", "Command line dan zoyyad"],
                    [
                      "The service that sees and records, and the commands that talk to it. Free under AGPL-3.0.",
                      "Layanan yang melihat dan mencatat, dan perintah yang berbicara dengannya. Gratis di bawah AGPL-3.0.",
                    ],
                    true,
                  ],
                  [
                    "laptop",
                    ["Apps for Mac, iPhone and iPad", "Aplikasi untuk Mac, iPhone, dan iPad"],
                    [
                      "The question at the moment of the connection, the map and the traffic chart on the Mac; blocklists on the phone.",
                      "Pertanyaan pada saat sambungan terjadi, peta, dan grafik lalu lintas di Mac; daftar blokir di ponsel.",
                    ],
                    false,
                  ],
                  [
                    "cloud",
                    ["Zoyya Cloud", "Zoyya Cloud"],
                    [
                      "Your rules and profiles on all your devices, end-to-end encrypted. Answer a question of your Mac from your phone.",
                      "Aturan dan profil Anda di semua perangkat Anda, terenkripsi ujung ke ujung. Jawab pertanyaan Mac Anda dari ponsel.",
                    ],
                    false,
                  ],
                  [
                    "users",
                    ["Office devices and their network", "Perangkat kantor dan jaringannya"],
                    ["The same rules for the computers of a company, managed in one place.", "Aturan yang sama untuk komputer sebuah perusahaan, dikelola di satu tempat."],
                    false,
                  ],
                ] as const
              ).map(([icon, title, body, ready]) => (
                <div className="card fam" key={icon} data-soon-block={ready ? undefined : ""}>
                  <span className="disc">
                    <I name={icon} size={22} />
                  </span>
                  <div>
                    <div className="head">
                      <h3 className="t-h4">{t(title[0], title[1])}</h3>
                      {ready ? <Ready>{t("Available", "Tersedia")}</Ready> : <Soon lang={lang} />}
                    </div>
                    <p className="t-small">{t(body[0], body[1])}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="family-pic pic flow" id="suite-pic">
              <Art
                name="suite"
                label={t(
                  "zoyyad at the centre, linked to a laptop with the command line, a Mac, an iPhone, an iPad and the cloud. The command line and zoyyad are available; the apps and Zoyya Cloud: Coming soon.",
                  "zoyyad di tengah, terhubung ke laptop dengan command line, Mac, iPhone, iPad, dan cloud. Command line dan zoyyad tersedia; aplikasi dan Zoyya Cloud: Segera hadir.",
                )}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="sec" id="faq">
        <div className="wrap grid faq-grid">
          <div className="faq-intro">
            <h2 className="t-h2">{t("Zoyya questions, answered", "Pertanyaan tentang Zoyya, terjawab")}</h2>
            <p className="t-lead">{t("The short answers. The docs and the security page hold the long ones.", "Jawaban singkatnya. Dokumentasi dan halaman keamanan memuat jawaban panjangnya.")}</p>
          </div>
          <div className="faq-list">
            <details open>
              <summary>
                {t("Is Zoyya free?", "Apakah Zoyya gratis?")}
                <I name="chevron-down" size={20} />
              </summary>
              <p>
                {t(
                  "The command line and zoyyad are free and open source under AGPL-3.0, for any purpose, at home or at work. The apps and Zoyya Cloud are the paid plan: Coming soon.",
                  "Command line dan zoyyad gratis dan bersumber terbuka di bawah AGPL-3.0, untuk tujuan apa pun, di rumah atau di kantor. Aplikasi dan Zoyya Cloud adalah paket berbayar: Segera hadir.",
                )}
              </p>
            </details>
            <details>
              <summary>
                {t("Does Zoyya send my data anywhere?", "Apakah Zoyya mengirim data saya ke mana pun?")}
                <I name="chevron-down" size={20} />
              </summary>
              <p>{t("No. The log stays on your machine, readable by root only, with a retention setting.", "Tidak. Log tetap di mesin Anda, hanya bisa dibaca root, dengan pengaturan masa simpan.")}</p>
            </details>
            <details>
              <summary>
                {t("Can my AI agent switch Zoyya off?", "Bisakah agen AI saya mematikan Zoyya?")}
                <I name="chevron-down" size={20} />
              </summary>
              <p>
                {t(
                  "No. An agent may read. Every command that loosens is for a person only, and no flag opens it for an agent.",
                  "Tidak. Agen boleh membaca. Setiap perintah yang melonggarkan hanya untuk manusia, dan tidak ada flag yang membukanya untuk agen.",
                )}
              </p>
            </details>
            <details>
              <summary>
                {t("Which systems does Zoyya run on?", "Zoyya berjalan di sistem apa saja?")}
                <I name="chevron-down" size={20} />
              </summary>
              <p>
                {t(
                  `The sensor runs on Linux 5.9 and later with kernel BTF and cgroup v2. ${TESTED_ON.en} macOS and Windows: Coming soon.`,
                  `Sensornya berjalan di Linux 5.9 dan yang lebih baru dengan BTF kernel dan cgroup v2. ${TESTED_ON.id} macOS dan Windows: Segera hadir.`,
                )}
              </p>
            </details>
            <details>
              <summary>
                {t("How is Zoyya different from other firewalls?", "Apa beda Zoyya dengan firewall lain?")}
                <I name="chevron-down" size={20} />
              </summary>
              <p>
                {t(
                  "Zoyya works from a terminal, keeps its rules in one file you can read and keep in git, and gives an AI agent JSON with fixed error codes.",
                  "Zoyya bekerja dari terminal, menyimpan aturannya dalam satu file yang bisa dibaca dan disimpan di git, dan memberi agen AI JSON dengan kode error yang tetap.",
                )}{" "}
                <a className="link" href={pathOf(lang, "compare")}>
                  {t("See the comparison", "Lihat perbandingannya")}
                </a>
                .
              </p>
            </details>
          </div>
          <div className="pic faq-pic">
            <Art
              name="security"
              label={t(
                "The Zoyya gate with its curtain closed: a terminal's connection stops at the bar across the path. Behind the terminal, the stack of audit rows that records each change.",
                "Gerbang Zoyya dengan tirai tertutup: sambungan dari terminal berhenti di palang yang melintang di jalurnya. Di belakang terminal, tumpukan baris audit yang mencatat setiap perubahan.",
              )}
            />
          </div>
        </div>
      </section>

      <section className="sec sunken" id="start">
        <div className="wrap grid close-grid">
          <div className="close-copy">
            <h2 className="t-h2">{t("Get the Zoyya command line", "Dapatkan command line Zoyya")}</h2>
            <p className="t-lead">
              {t(
                "Install it on Linux today from a deb or rpm package. Homebrew and Windows: Coming soon.",
                "Pasang di Linux hari ini dari paket deb atau rpm. Homebrew dan Windows: Segera hadir.",
              )}
            </p>
          </div>
          <div className="actions close-actions">
            <Btn href={pathOf(lang, "download")} icon="download" kind="primary">
              {t("Get Zoyya", "Dapatkan Zoyya")}
            </Btn>
            <Btn href={REPO_URL} icon="github" kind="secondary">
              {t("View the source", "Lihat kode sumber")}
            </Btn>
          </div>
          <div className="close-vis">
            <div className="close-cmd">
              <Win lang={lang} icon="terminal" name={t("Terminal", "Terminal")} copy="build-cmd">
                <pre id="build-cmd" className="nowrap" tabIndex={0}>
                  {linesOf("deb", "amd64").map((line, n, all) => (
                    <span key={n}>
                      <span className="p">$</span> {line}
                      {n < all.length - 1 ? "\n" : null}
                    </span>
                  ))}
                </pre>
              </Win>
              <p className="t-small install-note">{ATTEST_NOTE[lang]}</p>
            </div>
            <div className="pic">
              <Art
                name="download"
                label={t(
                  "A laptop and the Zoyya package beside it, with the path from the package into the laptop: the command line, installed from its package.",
                  "Laptop dan paket Zoyya di sampingnya, dengan jalur dari paket ke laptop: command line, dipasang dari paketnya.",
                )}
              />
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
