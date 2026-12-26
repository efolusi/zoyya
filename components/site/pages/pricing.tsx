import { Art } from "../art"
import { tr } from "../chrome"
import { I } from "../icon"
import { Btn, Ready, SOON, Soon } from "../parts"
import { pathOf, type Lang } from "@/lib/site/i18n"
import { COMMERCIAL_LICENSE_URL } from "@/lib/addresses"

export function PricingPage({ lang }: { lang: Lang }) {
  const t = tr(lang)
  return (
    <>
      <section className="page-hero" data-enter="">
        <div className="wrap ph-grid">
          <div className="ph-copy hero-text">
            <h1 className="t-display">{t("Zoyya pricing: free on your own computer", "Harga Zoyya: gratis di komputer Anda sendiri")}</h1>
            <p className="t-lead enter">
              {t(
                "The command line and its service cost nothing, for any purpose, at home or at work. The apps and Zoyya Cloud are the paid plan.",
                "Baris perintah dan layanannya tidak dipungut biaya, untuk tujuan apa pun, di rumah atau di kantor. Aplikasi dan Zoyya Cloud adalah paket berbayar.",
              )}
            </p>
            <div className="badges enter">
              <Soon lang={lang} text={t(`Paid plan: ${SOON.en}`, `Paket berbayar: ${SOON.id}`)} />
            </div>
          </div>
          <div className="ph-art enter-art">
            <Art
              name="pricing"
              label={t(
                "Three plinths of rising height: the free command line on a laptop, the apps on a laptop on a box, and Zoyya Cloud on the highest.",
                "Tiga alas yang makin tinggi: baris perintah gratis di laptop, aplikasi di laptop di atas kotak, dan Zoyya Cloud di alas tertinggi.",
              )}
            />
          </div>
        </div>
      </section>

      <section className="sec" id="plans">
        <div className="wrap">
          <div className="sec-head">
            <h2 className="t-h2">{t("The Zoyya plans", "Paket Zoyya")}</h2>
            <p className="t-lead">
              {t(
                "One engine and one rule file in every plan. A paid plan adds screens, sync and devices, never a rule the free one lacks.",
                "Satu mesin dan satu file aturan di setiap paket. Paket berbayar menambah layar, sinkronisasi, dan perangkat, tidak pernah aturan yang tidak dimiliki paket gratis.",
              )}
            </p>
          </div>
          <div className="cards3 sec-body plans">
            <div className="card plan lead">
              <span className="disc">
                <I name="terminal" size={24} />
              </span>
              <div className="head">
                <h3 className="t-h3">{t("Free", "Gratis")}</h3>
                <Ready>{t("Available", "Tersedia")}</Ready>
              </div>
              <div className="price">
                <b>$0</b>
                <span>{t("for ever", "selamanya")}</span>
              </div>
              <ul className="list-check">
                {(
                  [
                    ["The Zoyya command line and zoyyad", "Baris perintah Zoyya dan zoyyad"],
                    ["The Linux sensor and the audit record", "Sensor Linux dan catatan audit"],
                    ["Every safety tier, rules and the strict modes", "Setiap tingkat keamanan, aturan, dan mode ketat"],
                    ["Text for you, JSON for your agent", "Teks untuk Anda, JSON untuk agen Anda"],
                  ] as const
                ).map(([en, id]) => (
                  <li key={en}>
                    <I name="check" size={16} />
                    {t(en, id)}
                  </li>
                ))}
              </ul>
              <div className="actions">
                <Btn href={pathOf(lang, "download")} icon="download" kind="primary">
                  {t("Get Zoyya", "Dapatkan Zoyya")}
                </Btn>
              </div>
            </div>
            <div className="card plan" data-soon-block="">
              <span className="disc">
                <I name="laptop" size={24} />
              </span>
              <div className="head">
                <h3 className="t-h3">{t("Personal", "Pribadi")}</h3>
                <Soon lang={lang} />
              </div>
              <div className="price price-later">
                <span>{t("Adds the apps and sync to the free plan.", "Menambahkan aplikasi dan sinkronisasi ke paket gratis.")}</span>
              </div>
              <ul className="list-check">
                {(
                  [
                    ["laptop", "The Mac app: the question at the moment of the connection", "Aplikasi Mac: pertanyaan pada saat sambungan terjadi"],
                    ["smartphone", "iPhone and iPad: blocklists on the device", "iPhone dan iPad: daftar blokir di perangkat"],
                    ["cloud", "Zoyya Cloud: your rules on all your devices", "Zoyya Cloud: aturan Anda di semua perangkat Anda"],
                  ] as const
                ).map(([icon, en, id]) => (
                  <li className="soon" key={en}>
                    <I name={icon} size={16} />
                    {t(en, id)}
                  </li>
                ))}
              </ul>
              <div className="actions">
                <a className="link tap" href={pathOf(lang, "download", "apps")}>
                  {t("Read about the apps", "Baca tentang aplikasinya")}
                </a>
              </div>
            </div>
            <div className="card plan" data-soon-block="">
              <span className="disc">
                <I name="users" size={24} />
              </span>
              <div className="head">
                <h3 className="t-h3">{t("Office", "Kantor")}</h3>
                <Soon lang={lang} />
              </div>
              <div className="price price-later">
                <span>{t("Adds the company's devices to one rule set.", "Menambahkan perangkat perusahaan ke satu set aturan.")}</span>
              </div>
              <ul className="list-check">
                {(
                  [
                    ["users", "The company's devices and their network", "Perangkat perusahaan dan jaringannya"],
                    ["layers", "One rule set for every device, managed in one place", "Satu set aturan untuk setiap perangkat, dikelola di satu tempat"],
                    ["file-text", "The audit record of every device", "Catatan audit setiap perangkat"],
                  ] as const
                ).map(([icon, en, id]) => (
                  <li className="soon" key={en}>
                    <I name={icon} size={16} />
                    {t(en, id)}
                  </li>
                ))}
              </ul>
              <div className="actions">
                <a className="link tap" href={pathOf(lang, "security")}>
                  {t("Read how Zoyya keeps devices safe", "Baca cara Zoyya menjaga perangkat")}
                </a>
              </div>
            </div>
          </div>
          <p className="note">
            <I name="info" size={16} />
            {t(
              "Paid plan: Coming soon.",
              "Paket berbayar: Segera hadir.",
            )}
          </p>
        </div>
      </section>

      <section className="sec sunken" id="license">
        <div className="wrap grid lic">
          <div className="lic-copy">
            <h2 className="t-h2">{t("The Zoyya licence, in short", "Lisensi Zoyya, singkatnya")}</h2>
            <p className="t-lead">
              {t(
                "The command line is free software under AGPL-3.0. Build Zoyya into a closed product, or work where AGPL is not allowed: a commercial licence is there for that.",
                "Baris perintahnya perangkat lunak bebas di bawah AGPL-3.0. Untuk membangun Zoyya ke dalam produk tertutup, atau bekerja di tempat yang tidak mengizinkan AGPL: tersedia lisensi komersial.",
              )}
            </p>
          </div>
          <div className="lic-list">
            <div className="card lic-card">
              <span className="disc">
                <I name="file-text" size={24} />
              </span>
              <ul className="list-check">
                {(
                  [
                    ["Use it for any purpose, at home or at work", "Gunakan untuk tujuan apa pun, di rumah atau di kantor"],
                    ["Change it and share your changes under the same licence", "Ubah dan bagikan perubahan Anda di bawah lisensi yang sama"],
                    ["Offer it over a network: share the source of your version", "Tawarkan lewat jaringan: bagikan kode sumber versi Anda"],
                    ["The kernel programs in bpf/ are under GPL-2.0-only", "Program kernel di bpf/ berada di bawah GPL-2.0-only"],
                  ] as const
                ).map(([en, id]) => (
                  <li key={en}>
                    <I name="check" size={16} />
                    {t(en, id)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="lic-actions">
            <div className="actions">
              <Btn href={COMMERCIAL_LICENSE_URL} icon="file-text" kind="secondary">
                {t("Read the commercial licence", "Baca lisensi komersial")}
              </Btn>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
