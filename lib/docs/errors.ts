import type { Lang } from "../site/i18n"

/**
 * What each error code of the catalogue means and what to do, in both languages. The codes and their exit
 * codes come from the catalogue (lib/docs/reference.json); test/docs.test.ts fails when a code is here that
 * the catalogue does not have, or the other way round. The words follow internal/out/codes.go and the
 * README of the command line at the release the site offers.
 */
export const ERROR_HELP: Record<string, Record<Lang, { means: string; fix: string }>> = {
  CANCELLED: {
    en: { means: "You stopped the command before it finished.", fix: "Run it again when you are ready." },
    id: { means: "Anda menghentikan perintah sebelum selesai.", fix: "Jalankan lagi saat Anda siap." },
  },
  NOT_BUILT: {
    en: { means: "The command is known but has no code behind it yet.", fix: "Its page says Coming soon." },
    id: { means: "Perintahnya dikenal, tetapi belum ada kodenya.", fix: "Halamannya bertanda Segera hadir." },
  },
  TIER_MISSING: {
    en: { means: "No tier check can run for this command yet.", fix: "Use a command that is Available today." },
    id: { means: "Belum ada pemeriksaan tingkat yang bisa berjalan untuk perintah ini.", fix: "Pakai perintah yang Tersedia hari ini." },
  },
  USAGE: {
    en: { means: "A word, flag or value is wrong for this command.", fix: "Add --help to the command to see what it takes." },
    id: { means: "Ada kata, flag, atau nilai yang salah untuk perintah ini.", fix: "Tambahkan --help ke perintah itu untuk melihat yang diterimanya." },
  },
  RULE_INVALID: {
    en: { means: "The rule cannot be held as written.", fix: "Read the hint, fix the field it names, and try again. zoyya rule check FILE checks a file first." },
    id: { means: "Aturan itu tidak bisa dipegang seperti yang ditulis.", fix: "Baca petunjuknya, perbaiki kolom yang disebut, lalu coba lagi. zoyya rule check FILE memeriksa file lebih dulu." },
  },
  LIST_INVALID: {
    en: { means: "The host list cannot be read.", fix: "Check the file or address of the list." },
    id: { means: "Daftar host tidak bisa dibaca.", fix: "Periksa file atau alamat daftarnya." },
  },
  PROGRAM_INVALID: {
    en: { means: "The name fits several programs.", fix: "The hint lists them. Name the program by its full path." },
    id: { means: "Nama itu cocok dengan beberapa program.", fix: "Petunjuknya mendaftar program itu. Sebut program dengan path lengkapnya." },
  },
  PLATFORM_UNSUPPORTED: {
    en: { means: "This system is not supported yet. Zoyya runs on Linux today.", fix: "Use Linux. macOS and Windows are Coming soon." },
    id: { means: "Sistem ini belum didukung. Zoyya berjalan di Linux hari ini.", fix: "Pakai Linux. macOS dan Windows Segera hadir." },
  },
  NOTIFICATION_UNSUPPORTED: {
    en: { means: "This system cannot show the notice the rule asks for.", fix: "Use another action for the rule." },
    id: { means: "Sistem ini tidak bisa menampilkan pemberitahuan yang diminta aturan.", fix: "Pakai tindakan lain untuk aturan itu." },
  },
  CONFIG_INVALID: {
    en: { means: "A config file failed its checks. The last good content stays in force.", fix: "Run zoyya status to see the file and the problem, then fix the file." },
    id: { means: "File konfigurasi gagal diperiksa. Isi terakhir yang baik tetap berlaku.", fix: "Jalankan zoyya status untuk melihat file dan masalahnya, lalu perbaiki filenya." },
  },
  AUDIT_INVALID: {
    en: { means: "The record of changes does not check: a careless edit or a damaged disk.", fix: "zoyya audit check names the first row that does not fit." },
    id: { means: "Catatan perubahan tidak lolos pemeriksaan: suntingan yang ceroboh atau disk yang rusak.", fix: "zoyya audit check menyebut baris pertama yang tidak cocok." },
  },
  RULE_NOT_FOUND: {
    en: { means: "No rule has that number or id.", fix: "Run zoyya rule list to see the rules and their numbers." },
    id: { means: "Tidak ada aturan dengan nomor atau id itu.", fix: "Jalankan zoyya rule list untuk melihat aturan dan nomornya." },
  },
  PROFILE_NOT_FOUND: {
    en: { means: "No profile has that name.", fix: "Profiles are Coming soon." },
    id: { means: "Tidak ada profil dengan nama itu.", fix: "Profil Segera hadir." },
  },
  REQUEST_NOT_FOUND: {
    en: { means: "No waiting question has that name.", fix: "Questions are Coming soon." },
    id: { means: "Tidak ada pertanyaan menunggu dengan nama itu.", fix: "Pertanyaan Segera hadir." },
  },
  CONNECTION_NOT_FOUND: {
    en: { means: "No connection you may read has that number or name.", fix: "Run zoyya connection list to see the numbers. Another account's connections need root." },
    id: { means: "Tidak ada sambungan yang boleh Anda baca dengan nomor atau nama itu.", fix: "Jalankan zoyya connection list untuk melihat nomornya. Sambungan akun lain butuh root." },
  },
  HOSTLIST_NOT_FOUND: {
    en: { means: "No host list has that name.", fix: "Host lists are Coming soon." },
    id: { means: "Tidak ada daftar host dengan nama itu.", fix: "Daftar host Segera hadir." },
  },
  GROUP_NOT_FOUND: {
    en: { means: "No group of rules has that name.", fix: "Groups of rules are Coming soon." },
    id: { means: "Tidak ada grup aturan dengan nama itu.", fix: "Grup aturan Segera hadir." },
  },
  SENSOR_MISSING: {
    en: { means: "The sensor that sees connections is not running.", fix: "Run zoyya doctor. It says what the sensor found and how to fix it." },
    id: { means: "Sensor yang melihat sambungan tidak berjalan.", fix: "Jalankan zoyya doctor. Perintah ini menyebut temuan sensor dan cara memperbaikinya." },
  },
  SERVICE_MISSING: {
    en: { means: "The service is not installed on this system.", fix: "Run sudo zoyya service install." },
    id: { means: "Layanannya belum terpasang di sistem ini.", fix: "Jalankan sudo zoyya service install." },
  },
  SERVICE_UNREACHABLE: {
    en: { means: "zoyyad, the service, does not answer.", fix: "Run zoyya doctor, then sudo zoyya service start." },
    id: { means: "zoyyad, layanannya, tidak menjawab.", fix: "Jalankan zoyya doctor, lalu sudo zoyya service start." },
  },
  LIST_UNREACHABLE: {
    en: { means: "A host list cannot be downloaded.", fix: "Check the network and the address of the list." },
    id: { means: "Daftar host tidak bisa diunduh.", fix: "Periksa jaringan dan alamat daftarnya." },
  },
  SERVICE_DENIED: {
    en: { means: "zoyyad refused the request.", fix: "Read the message. It says why." },
    id: { means: "zoyyad menolak permintaan itu.", fix: "Baca pesannya. Pesan itu menyebut alasannya." },
  },
  LIST_FAILED: {
    en: { means: "The host list could not be used.", fix: "Read the message and try again." },
    id: { means: "Daftar host tidak bisa dipakai.", fix: "Baca pesannya, lalu coba lagi." },
  },
  LOG_FAILED: {
    en: { means: "The log cannot be written, so a change that needs an audit row is refused.", fix: "Run zoyya doctor. Check the disk space of /var/lib/zoyya." },
    id: { means: "Log tidak bisa ditulis, sehingga perubahan yang butuh baris audit ditolak.", fix: "Jalankan zoyya doctor. Periksa ruang disk di /var/lib/zoyya." },
  },
  ADMIN_REQUIRED: {
    en: { means: "The command needs admin rights.", fix: "The answer repeats the command with sudo in front. Paste it." },
    id: { means: "Perintah ini butuh hak admin.", fix: "Jawabannya mengulang perintah dengan sudo di depannya. Tempel perintah itu." },
  },
  NEEDS_PERSON: {
    en: { means: "The change needs a person's yes, and none was given.", fix: "Run it yourself with sudo at a terminal and answer the password or code. An AI agent cannot give this yes." },
    id: { means: "Perubahan ini butuh persetujuan manusia, dan belum ada.", fix: "Jalankan sendiri dengan sudo di terminal, lalu jawab kata sandi atau kodenya. Agen AI tidak bisa memberi persetujuan ini." },
  },
  PROTECTED_TARGET: {
    en: { means: "The rule or profile is protected.", fix: "It takes a person's yes first. An AI agent stops here and asks; after the yes, run the command again with --yes." },
    id: { means: "Aturan atau profilnya dilindungi.", fix: "Perubahan ini butuh persetujuan manusia dulu. Agen AI berhenti di sini dan bertanya; setelah disetujui, jalankan lagi perintahnya dengan --yes." },
  },
  POLICY_BLOCKED: {
    en: { means: "A managed policy does not allow this change.", fix: "Ask the person who manages the computer." },
    id: { means: "Kebijakan terkelola tidak mengizinkan perubahan ini.", fix: "Tanyakan kepada orang yang mengelola komputer itu." },
  },
  SAFETY_SETTING: {
    en: { means: "The value is below a safe minimum.", fix: "Choose a value at the minimum or above it." },
    id: { means: "Nilainya di bawah batas aman.", fix: "Pilih nilai yang sama dengan batas itu atau di atasnya." },
  },
  CONFIRM_REQUIRED: {
    en: { means: "The change is large, such as removing more than 3 rules at once.", fix: "It takes a person's yes first. An AI agent stops here and asks; after the yes, run the command again with --yes." },
    id: { means: "Perubahannya besar, misalnya menghapus lebih dari 3 aturan sekaligus.", fix: "Perubahan ini butuh persetujuan manusia dulu. Agen AI berhenti di sini dan bertanya; setelah disetujui, jalankan lagi perintahnya dengan --yes." },
  },
  SERVICE_TIMEOUT: {
    en: { means: "zoyyad did not answer in time.", fix: "Run zoyya status, then try again." },
    id: { means: "zoyyad tidak menjawab tepat waktu.", fix: "Jalankan zoyya status, lalu coba lagi." },
  },
  ROLLBACK_TIMEOUT: {
    en: { means: "block-all was not confirmed in 60 seconds, so the mode before came back.", fix: "Run the same command again within 60 seconds to keep block-all." },
    id: { means: "block-all tidak dikonfirmasi dalam 60 detik, sehingga mode sebelumnya kembali.", fix: "Jalankan perintah yang sama lagi dalam 60 detik agar block-all tetap berlaku." },
  },
  RULE_EXISTS: {
    en: { means: "A rule like this one is already there.", fix: "Run zoyya rule list to find it." },
    id: { means: "Aturan seperti ini sudah ada.", fix: "Jalankan zoyya rule list untuk menemukannya." },
  },
  PROFILE_EXISTS: {
    en: { means: "A profile with that name is already there.", fix: "Choose another name." },
    id: { means: "Profil dengan nama itu sudah ada.", fix: "Pilih nama lain." },
  },
  RULE_IN_USE: {
    en: { means: "Something else still uses the rule.", fix: "Read the message. It names what uses it." },
    id: { means: "Aturan itu masih dipakai oleh hal lain.", fix: "Baca pesannya. Pesan itu menyebut yang memakainya." },
  },
  RULE_CHANGED: {
    en: { means: "The rules moved while you decided.", fix: "Run zoyya rule list and try again." },
    id: { means: "Aturan berubah saat Anda memutuskan.", fix: "Jalankan zoyya rule list, lalu coba lagi." },
  },
}
