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
  ["sliders-horizontal", "safety", "It turns off a check of zoyya. It needs a person's yes.", "Mematikan salah satu pemeriksaan zoyya. Perlu persetujuan manusia."],
  ["user", "person", "Only a person runs it. No flag opens it for an agent.", "Hanya manusia yang menjalankannya. Tidak ada flag yang membukanya untuk agen."],
] as const

export function SecurityPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <>
      <section className="page-hero" data-enter="">
        <div className="wrap ph-grid">
          <div className="ph-copy hero-text">
            <h1 className="t-display">{t("zoyya security: an agent can help, never loosen", "Keamanan zoyya: agen boleh membantu, tidak pernah melonggarkan")}</h1>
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
                "The zoyya gate with its curtain closed: a terminal's connection stops at the bar across the path. Behind the terminal, the stack of audit rows that records each change.",
                "Gerbang zoyya dengan tirai tertutup: sambungan dari terminal berhenti di palang yang melintang di jalurnya. Di belakang terminal, tumpukan baris audit yang mencatat setiap perubahan.",
              )}
            />
          </div>
        </div>
      </section>

      <section className="sec" id="tiers">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("The zoyya safety tiers", "Tingkat keamanan zoyya")}</h2>
            <p className="t-lead">{t("Word for word as zoyya prints them in the help of every command.", "Diterjemahkan dari kata-kata yang dicetak zoyya di bantuan setiap perintah.")}</p>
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
            <h2 className="t-h2">{t("Four zoyya guards before a change counts", "Empat penjaga zoyya sebelum perubahan berlaku")}</h2>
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
                  ["Files only root can write", "Berkas yang hanya bisa ditulis root"],
                  [
                    "zoyyad reads a rule or config file only when root owns it and its folders, and no other account can write them. The socket's folder is held to the same rule.",
                    "zoyyad membaca berkas aturan atau konfigurasi hanya jika root memiliki berkas itu dan map-mapnya, dan tidak ada akun lain yang bisa menulisnya. Map soket tunduk pada aturan yang sama.",
                  ],
                ],
                [
                  "refresh-cw",
                  ["Judged again before it is written", "Dinilai lagi sebelum ditulis"],
                  [
                    "A change is refused with RULE_CHANGED when the file moved since a person confirmed it, or when it now needs more than it was given.",
                    "Perubahan ditolak dengan RULE_CHANGED jika berkasnya berubah sejak manusia mengonfirmasinya, atau jika kini perubahan itu butuh lebih dari yang diberikan.",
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
            <h2 className="t-h2">{t("The zoyya limits, in plain words", "Batasan zoyya, dengan kata-kata sederhana")}</h2>
            <p className="t-lead">{t("What zoyya does not protect against, so you can plan around it.", "Apa yang tidak dijaga zoyya, agar Anda bisa memperhitungkannya.")}</p>
            <div className="limits-pic">
              <Art
                name="record"
                label={t(
                  "Five audit rows stepping up, each linked to the one before by its hash, beside the rule file whose changes they record.",
                  "Lima baris audit yang naik bertingkat, masing-masing terkait ke baris sebelumnya lewat hash-nya, di samping berkas aturan yang perubahannya dicatat.",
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
                    "zoyya is a tool for seeing and for policy, not a wall against a program that already runs as root.",
                    "zoyya adalah alat untuk melihat dan untuk kebijakan, bukan tembok terhadap program yang sudah berjalan sebagai root.",
                  ],
                ],
                [
                  ["The audit chain has no key", "Rantai audit tidak memakai kunci"],
                  [
                    "It finds a careless edit or a damaged disk. An account that may write the database, which only root may, can rewrite it unseen.",
                    "Rantai ini menemukan suntingan yang ceroboh atau disk yang rusak. Akun yang boleh menulis basis datanya, yaitu hanya root, bisa menulis ulang tanpa terlihat.",
                  ],
                ],
                [
                  ["A host name needs a lookup zoyya sees", "Nama host butuh pencarian DNS yang dilihat zoyya"],
                  [
                    "A program that resolves names itself, such as a browser with its own encrypted DNS, is matched by its address.",
                    "Program yang menerjemahkan nama sendiri, seperti peramban dengan DNS terenkripsinya sendiri, dicocokkan lewat alamatnya.",
                  ],
                ],
                [
                  ["btrfs needs a kernel that describes it", "btrfs butuh kernel yang menjelaskannya"],
                  [
                    "On a kernel that does not describe btrfs's types, no program on btrfs is proven, and zoyya doctor shows it as a fault with its fix.",
                    "Di kernel yang tidak menjelaskan tipe btrfs, tidak ada program di btrfs yang terbukti, dan zoyya doctor menampilkannya sebagai gangguan beserta perbaikannya.",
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
