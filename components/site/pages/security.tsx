import { Art } from "../art"
import { tr } from "../chrome"
import { I } from "../icon"
import { Btn } from "../parts"
import type { Lang } from "@/lib/site/i18n"
import { SECURITY_URL } from "@/lib/addresses"

/** The six safety tiers, word for word as `zoyya ... --help` prints them (test/cli-table.test.ts checks the names). */
export const TIERS = [
  ["eye", "read", "It only looks. An agent may run it.", "Hanya melihat. Agen boleh menjalankannya."],
  ["shield-check", "change", "It can be undone, or it only tightens. An agent may run it.", "Bisa dibatalkan, atau hanya mengetatkan. Agen boleh menjalankannya."],
  ["lock", "protected", "It changes a protected target. It needs a person's yes.", "Mengubah target yang dilindungi. Perlu persetujuan manusia."],
  ["triangle-alert", "dangerous", "It cannot be undone. It needs a person's yes.", "Tidak bisa dibatalkan. Perlu persetujuan manusia."],
  ["sliders-horizontal", "safety", "It turns off a check of Zoyya. It needs a person's yes.", "Mematikan salah satu pemeriksaan Zoyya. Perlu persetujuan manusia."],
  [
    "user",
    "person",
    "Only a person runs it. No flag opens it for an agent. zoyyad asks the person to confirm it each time: an admin's password in polkit's prompt, or a code typed on the terminal.",
    "Hanya manusia yang menjalankannya. Tidak ada flag yang membukanya untuk agen. zoyyad meminta manusia mengonfirmasinya setiap kali: kata sandi admin di prompt polkit, atau kode yang diketik di terminal.",
  ],
] as const

export function SecurityPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <>
      <section className="page-hero" data-enter="">
        <div className="wrap ph-grid">
          <div className="ph-copy hero-text">
            <h1 className="t-display">{t("Zoyya security: an agent can help, never loosen", "Keamanan Zoyya: agen boleh membantu, tidak pernah melonggarkan")}</h1>
            <p className="t-lead enter">
              {t(
                "Every command carries a safety tier. zoyyad checks it for each call, against a caller it reads from the kernel.",
                "Setiap perintah membawa tingkat keamanan. zoyyad memeriksanya untuk setiap panggilan, terhadap pemanggil yang dibacanya dari kernel.",
              )}
            </p>
            <div className="actions enter">
              <Btn href={SECURITY_URL} icon="bug" kind="secondary">
                {t("Report a flaw", "Laporkan celah")}
              </Btn>
            </div>
          </div>
          <div className="ph-art enter-art">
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

      <section className="sec" id="tiers">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("The Zoyya safety tiers", "Tingkat keamanan Zoyya")}</h2>
            <p className="t-lead">{t("Word for word as Zoyya prints them in the help of every command.", "Diterjemahkan dari kata-kata yang dicetak Zoyya di bantuan setiap perintah.")}</p>
          </div>
          <div className="tiers sec-body">
            {TIERS.map(([icon, name, en, id]) => (
              <div className="tier" key={name} data-tier={name}>
                <span className="disc">
                  <I name={icon} size={18} />
                </span>
                <b>{name}</b>
                <p>{t(en, id)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec sunken" id="guards">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("Five Zoyya guards before a change counts", "Lima penjaga Zoyya sebelum perubahan berlaku")}</h2>
          </div>
          <div className="cards2 sec-body guards">
            {(
              [
                [
                  "cpu",
                  ["The caller, from the kernel", "Pemanggil, dari kernel"],
                  [
                    "zoyyad reads the caller's account and process from the kernel, never from the request. A request can mark itself as an agent; it cannot say it is a person or an admin.",
                    "zoyyad membaca akun dan proses pemanggil dari kernel, tidak pernah dari permintaannya. Permintaan bisa menandai dirinya sebagai agen; permintaan tidak bisa menyebut dirinya manusia atau admin.",
                  ],
                ],
                [
                  "folder",
                  ["Files only root can write", "File yang hanya bisa ditulis root"],
                  [
                    "zoyyad reads a rule or config file only when root owns it and its folders, and no other account can write them. The socket's folder is held to the same rule.",
                    "zoyyad membaca file aturan atau konfigurasi hanya jika root memiliki file itu dan folder-foldernya, dan tidak ada akun lain yang bisa menulisnya. Folder soket tunduk pada aturan yang sama.",
                  ],
                ],
                [
                  "refresh-cw",
                  ["Judged again before it is written", "Dinilai lagi sebelum ditulis"],
                  [
                    "A change is refused with RULE_CHANGED when the config file moved since a person confirmed it, or when it now needs more than it was given.",
                    "Perubahan ditolak dengan RULE_CHANGED jika file konfigurasinya berubah sejak manusia mengonfirmasinya, atau jika kini perubahan itu butuh lebih dari yang diberikan.",
                  ],
                ],
                [
                  "user",
                  ["A person's yes, from the system", "Persetujuan manusia, dari sistem"],
                  [
                    "Stopping or removing the service, or a setting that loosens, needs an admin's password through polkit, or a code typed at the terminal where polkit cannot ask. No flag stands in for either. A caller with an AI agent above it is refused before any check runs.",
                    "Menghentikan atau menghapus layanan, atau pengaturan yang melonggarkan, butuh kata sandi admin lewat polkit, atau kode yang diketik di terminal bila polkit tidak bisa bertanya. Tidak ada flag yang menggantikan keduanya. Pemanggil dengan agen AI di atasnya ditolak sebelum pemeriksaan apa pun berjalan.",
                  ],
                ],
                [
                  "file-text",
                  ["Recorded first", "Dicatat lebih dulu"],
                  [
                    "Its audit row is on disk before the change applies. A change that cannot be recorded is refused, and nothing is written.",
                    "Baris auditnya ada di disk sebelum perubahan berlaku. Perubahan yang tidak bisa dicatat ditolak, dan tidak ada yang ditulis.",
                  ],
                ],
              ] as const
            ).map(([icon, title, body]) => (
              <div className="card guard" key={icon}>
                <span className="disc">
                  <I name={icon} size={22} />
                </span>
                <h3 className="t-h4">{t(title[0], title[1])}</h3>
                <p className="t-small">{t(body[0], body[1])}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec" id="limits">
        <div className="wrap grid limits">
          <div className="limits-copy">
            <h2 className="t-h2">{t("The Zoyya limits, in plain words", "Batasan Zoyya, dengan kata-kata sederhana")}</h2>
            <p className="t-lead">{t("What Zoyya does not protect against, so you can plan around it.", "Apa yang tidak dijaga Zoyya, agar Anda bisa memperhitungkannya.")}</p>
            <div className="limits-pic">
              <Art
                name="record"
                label={t(
                  "Five audit rows stepping up, each linked to the one before by its hash, beside the rule file whose changes they record.",
                  "Lima baris audit yang naik bertingkat, masing-masing terkait ke baris sebelumnya lewat hash-nya, di samping file aturan yang perubahannya dicatat.",
                )}
              />
            </div>
          </div>
          <div className="limits-list">
            {(
              [
                [
                  ["Root malware is out of scope", "Malware dengan hak root di luar cakupan"],
                  [
                    "Zoyya is a tool for seeing and for policy, not a wall against a program that already runs as root.",
                    "Zoyya adalah alat untuk melihat dan untuk kebijakan, bukan tembok terhadap program yang sudah berjalan sebagai root.",
                  ],
                ],
                [
                  ["The audit chain has no key", "Rantai audit tidak memakai kunci"],
                  [
                    "It finds a careless edit or a damaged disk. An account that may write the database, which only root may, can rewrite it unseen.",
                    "Rantai ini menemukan perubahan yang ceroboh atau disk yang rusak. Akun yang boleh menulis database-nya, yaitu hanya root, bisa menulis ulang tanpa terlihat.",
                  ],
                ],
                [
                  ["A host name needs a lookup Zoyya sees", "Nama host butuh pencarian DNS yang dilihat Zoyya"],
                  [
                    "A program that resolves names itself, such as a browser with its own encrypted DNS, is matched by its address.",
                    "Program yang menerjemahkan nama sendiri, seperti browser dengan DNS terenkripsinya sendiri, dicocokkan lewat alamatnya.",
                  ],
                ],
                [
                  ["The typed code is weaker than a password", "Kode yang diketik lebih lemah daripada kata sandi"],
                  [
                    "Where polkit cannot ask, a program that can type into your terminal can answer the code. zoyya status names the check your machine has.",
                    "Bila polkit tidak bisa bertanya, program yang bisa mengetik di terminal Anda bisa menjawab kodenya. zoyya status menyebut pemeriksaan yang dimiliki mesin Anda.",
                  ],
                ],
                [
                  ["The packages are attested, not signed", "Paketnya membawa atestasi, belum ditandatangani"],
                  [
                    "No package key signs them yet. Check each file against SHA256SUMS and with gh attestation verify before you install it.",
                    "Belum ada kunci paket yang menandatanganinya. Periksa setiap file dengan SHA256SUMS dan gh attestation verify sebelum memasangnya.",
                  ],
                ],
                [
                  ["btrfs needs a kernel that describes it", "btrfs butuh kernel yang mengenal tipenya"],
                  [
                    "On a kernel that does not describe btrfs's types, no program on btrfs is proven, and zoyya doctor shows it as a fault with its fix.",
                    "Di kernel yang tidak mengenal tipe btrfs, tidak ada program di btrfs yang terbukti, dan zoyya doctor menampilkannya sebagai gangguan beserta perbaikannya.",
                  ],
                ],
              ] as const
            ).map(([title, body]) => (
              <div className="card limit" key={title[0]}>
                <I name="triangle-alert" size={20} />
                <div>
                  <b>{t(title[0], title[1])}</b>
                  <p className="t-small">{t(body[0], body[1])}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
