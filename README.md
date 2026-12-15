# AdBlock YouTube x AdBlock Universal

Userscript pemblokir iklan untuk **YouTube** (desktop & mobile web) sekaligus **AdBlock universal** untuk semua situs web. Dirancang untuk memblokir iklan pada lapisan jaringan, respons API, pemutar video, dan elemen DOM — termasuk iklan banner, popunder, serta overlay — lengkap dengan tombol daya kapsul mengambang khusus di YouTube.

- **Nama script:** `Blokir Iklan YouTube + AdBlock Universal`
- **Versi:** `1.0.1`
- **File userscript:** [`adblock-youtube-universal.user.js`](./adblock-youtube-universal.user.js)
- **Izin (`@grant`):** `none` (tidak memerlukan izin GM khusus)
- **Waktu eksekusi (`@run-at`):** `document-start`
- **Cakupan:** `*://*/*` (kecuali `*://*.googlevideo.com/*`)
- **Lisensi:** [MIT](./LICENSE)

> **Catatan format file:** File [`adblock-youtube-universal.user.js`](./adblock-youtube-universal.user.js) adalah hasil bundle JavaScript (kompilasi `esbuild` dari 15 modul TypeScript `src/*.ts`) dengan header `// ==UserScript==` sehingga dapat langsung dipasang di manajer userscript tanpa proses build tambahan.

## Fitur Utama

### YouTube (`youtube.com`, `youtube-nocookie.com`, `youtu.be`)
- **Pencegatan jaringan & API:** Mencegat `fetch`, `XMLHttpRequest`, `navigator.sendBeacon`, dan `JSON.parse` untuk memblokir permintaan iklan serta membersihkan properti iklan (`adPlacements`, `playerAds`, `adSlots`, `adBreakHeartbeatParams`, `adParams`, `playerAdParams`, `adSafetyReason`, `importantForAds`) pada respons endpoint YouTube.
- **Pembersihan data awal halaman:** Membersihkan payload iklan pada `window.ytInitialPlayerResponse` dan `window.ytInitialData` saat halaman dimuat.
- **Blokir telemetri log event:** Memblokir permintaan `/youtubei/v*/log_event` saat opsi `privacy` aktif.
- **Mode stealth:** Menyamarkan properti `name`, `length`, dan `toString()` pada fungsi wrapper agar menyerupai fungsi bawaan browser.
- **Auto-skip & pemutar video:** Saat iklan terdeteksi pada pemutar, kecepatan pemutaran dinaikkan hingga `16x`, audio dibisukan sementara, tombol lewati iklan serta tombol tutup overlay diklik otomatis, lalu volume dan kecepatan asli dipulihkan kembali.
- **Pembersihan DOM (Desktop & Mobile):** Menggunakan `MutationObserver` dan sapuan berkala untuk menghapus slot iklan `ytd-*`, elemen iklan mobile web `ytm-*`, kartu bersponsor multi-bahasa (`Iklan`, `Bersponsor`, `Sponsored`, `Promoted`, dll.), overlay pemutar, serta dialog peringatan pemblokir iklan.
- **Dukungan akses video berbatas usia:** Mencoba membuka `playabilityStatus` berbatas usia melalui endpoint InnerTube player saat opsi `ageUnlock` aktif (tanpa mengunggah data ke server pihak ketiga).
- **Tombol daya kapsul mengambang (Shadow DOM):** Hanya muncul di YouTube (tidak tampil di iframe maupun situs lain):
  - Menampilkan status `AKTIF` / `NONAKTIF` dan jumlah iklan yang diblokir hari ini.
  - Klik untuk menghidupkan/mematikan AdBlock.
  - Dapat dilipat ke tepi kiri atau kanan layar (dan otomatis menyelip saat video sedang diputar).
  - Dapat diseret (*drag*) ke posisi lain, dikunci posisinya, atau dikembalikan ke posisi default kiri-bawah.

### AdBlock Universal (Semua Situs Non-YouTube)
- **Pemblokiran permintaan iklan:** Memblokir request ke 84 domain jaringan iklan unik (termasuk Google Ads, Amazon/Microsoft, popunder/CPM seperti PopAds/PopCash/PropellerAds/Adsterra, native ads seperti Taboola/Outbrain/Criteo/MGID, SSP/retargeting) serta pola URL iklan umum pada `fetch`, `XMLHttpRequest`, `sendBeacon`, dan `WebSocket`.
- **Perlindungan popup & klik:** Memblokir `window.open` lintas situs ke domain jaringan iklan, mencegah klik tautan `<a>` menuju domain iklan lintas situs, serta menahan handler `beforeunload` yang mengganggu.
- **Pembersihan DOM lintas lapisan:** Memindai dokumen utama, Shadow DOM, dan iframe *same-origin* menggunakan:
  - Selektor terkurasi (Google Ad Manager/AdSense, Taboola, Outbrain, Criteo, MGID, widget iklan generik, penanda `iklan`, serta aturan khusus untuk beberapa situs berita Indonesia seperti `detik.com`, `kompas.com`, `tribunnews.com`, `merdeka.com`, `liputan6.com`, `sripoku.com`, `beritajatim.com`, `cnbcindonesia.com`, `okezone.com`, dan `sindonews.com`).
  - Heuristik generik dengan daftar pengecualian untuk menghindari elemen struktural (`header`, `footer`, `navbar`, `sidebar`, `download`, `upload`, dll.).
  - Deteksi label teks bersponsor singkat.
- **Tanpa kapsul:** Di situs non-YouTube, pemblokiran berjalan otomatis di latar belakang tanpa menampilkan tombol kapsul.

## Cara Pemasangan

### 1. Pasang Manajer Userscript
- **Desktop (Chrome, Edge, Brave, Opera, Firefox):** Pasang [Tampermonkey](https://www.tampermonkey.net/) atau [Violentmonkey](https://violentmonkey.github.io/).
- **Android:** Gunakan browser yang mendukung ekstensi userscript (misalnya **Firefox for Android** atau **Kiwi Browser**) lalu pasang **Tampermonkey** / **Violentmonkey**, kemudian buka `m.youtube.com` atau situs lain melalui browser tersebut.

> **Penting:** Userscript **tidak bekerja** di aplikasi YouTube native (Android/iOS).

### 2. Instal Userscript
- **Instal langsung (1-klik) via rilis `v1.0.1`:**
  Buka tautan berikut setelah manajer userscript terpasang:
  [`adblock-youtube-universal.user.js` (v1.0.1 Raw)](https://github.com/abri45773-art/AdBlock-YouTube-x-AdBlock-universal/raw/refs/tags/v1.0.1/adblock-youtube-universal.user.js)
- **Atau instal manual:**
  1. Buka file [`adblock-youtube-universal.user.js`](./adblock-youtube-universal.user.js) di repositori ini lalu klik **Raw** (atau unduh arsip source code dari halaman [Releases](https://github.com/abri45773-art/AdBlock-YouTube-x-AdBlock-universal/releases)).
  2. Jika Tampermonkey / Violentmonkey tidak otomatis menampilkan halaman instalasi, buka dashboard ekstensi dan pilih **Create a new script** (Buat script baru).
  3. Tempel seluruh isi kode, lalu simpan (`Ctrl+S`).
  4. Muat ulang tab YouTube atau situs web yang ingin dibuka.

## Cara Penggunaan & Pengaturan

Setelah terpasang, seluruh fitur aktif secara default:

| Pengaturan | Default | Keterangan |
| --- | --- | --- |
| `enabled` | `true` | Sakelar utama AdBlock |
| `api` | `true` | Pencegatan jaringan/API & pembersihan JSON iklan YouTube |
| `autoSkip` | `true` | Percepatan iklan (16x), mute sementara, dan klik skip otomatis |
| `dom` | `true` | Pembersihan elemen iklan DOM di YouTube |
| `stealth` | `true` | Penyamaran wrapper `fetch`, `XHR`, `sendBeacon`, dan `JSON.parse` |
| `inlineButton` | `true` | Menampilkan tombol daya kapsul di YouTube |
| `privacy` | `true` | Memblokir permintaan `/youtubei/v*/log_event` |
| `ageUnlock` | `true` | Penanganan pemutaran video berbatas usia di YouTube |
| `universal` | `true` | AdBlock universal untuk situs non-YouTube |

Pengaturan, posisi tombol, dan statistik harian disimpan secara lokal per origin di browser melalui `localStorage` (dengan sinkronisasi antar-tab menggunakan event `storage`):
- `byi_userscript_settings_v1` — konfigurasi fitur
- `byi_userscript_stats_v1` — statistik harian (`blocked`, `savedMs`, reset otomatis setiap ganti tanggal)
- `byi_btn_folded`, `byi_btn_pos`, `byi_btn_locked`, `byi_kapsul_hidden_v1` — status tampilan tombol kapsul di YouTube
- `byi_age_unlocked:*` (`sessionStorage`) — cache sementara respons player yang baru dibuka

## Struktur Repositori

```text
.
├── adblock-youtube-universal.user.js   # Userscript siap pasang (bundle esbuild v1.0.1)
├── README.md                           # Dokumentasi dan panduan pemasangan
└── LICENSE                             # Lisensi MIT
```

Modul sumber TypeScript yang dibundel di dalam `adblock-youtube-universal.user.js`:
- `src/shared/rules.ts`, `src/shared/utils.ts`, `src/shared/types.ts`, `src/shared/ad-networks.ts`, `src/shared/dom-utils.ts`
- `src/core/adblocker.ts`, `src/core/globals.ts`, `src/core/age-unlock.ts`, `src/core/age-integration.ts`, `src/core/player.ts`, `src/core/dom.ts`, `src/core/ui-button.ts`, `src/core/ad-selectors.ts`, `src/core/universal.ts`
- `src/userscript/index.ts`

## Lisensi

Proyek ini dirilis di bawah lisensi [MIT](./LICENSE).
