# Ruang Digital — FT2 GitHub Integration Report

**Tanggal:** 10 Oktober 2026 (Asia/Jakarta)
**Repository:** `musa-cmyk/ruang-digital` (private), target `main`
**Keputusan:** source/compile gate **PASS**; gate FT2 penuh **BLOCKED — authenticated OWNER browser E2E belum diverifikasi**. FT3 tetap **CLOSED**.

## Source dan integrasi

- Source: `RuangDigital_Batch3_FT2_Source_Hardened.zip`, SHA-256 `8ab03bbe8369a72537048e2f3d2b073493b9dbc410b193bd2ffa6a8201c50bd6`.
- Patch: `RuangDigital_Batch3_FT2_Integration_Hardened_Patch.zip`, SHA-256 `73e8d150e31bcce3c627f4c7468e1e4d1ef6e7cb7395a87215d855691862e00c`.
- Seluruh 16 file patch cocok dengan arsip Hardened.
- Baseline GitHub: `b87738afb03adcba736dc05289b0f85e110520a1`, tree `fd3a249d7cb5e46401d364cb37c90aff920b1b03`. Semua 492 blob baseline dicocokkan byte/hash sebelum integrasi.
- Baseline memuat 6 file versi lama; ditambahkan route detail, dua komponen quotation, RPC/action FT2, tipe RPC, serta regression tests dan dokumen FT2.
- Source Android lama dipertahankan. Dihapus **233 file generated WebView assets** dan **1 file cache Supabase CLI**; `.gitignore` mencegah artefak dan kredensial masuk kembali.
- `build:preview` dihapus dan `NEXT_EXPORT=true` ditolak oleh konfigurasi Owner App. FT2 membutuhkan Next.js server runtime.
- README dan template environment root diperbaiki menjadi panduan monorepo/Supabase.

## Celah tambahan yang diperbaiki

Pada Hardened awal, kegagalan daftar client menyembunyikan seluruh area form termasuk pemilih sumber. Pengguna tidak bisa beralih ke lead yang tersedia.

Pemilih sumber kini selalu tampil. Dua regression tests merender komponen TSX sebenarnya dengan navigation/actions inert, tanpa akses database. Pada Hardened asli: 1 gagal, 1 lulus (exit 1). Pada source akhir: **2/2 PASS**. Tes ini memverifikasi hasil render; bukan browser E2E atau uji mutation ke Supabase.

## Verifikasi source akhir

Runtime: **Node 24.19.0, npm 11.9.0, Next.js 15.5.26, React 19.3.0, TypeScript 5.9.3**. Lockfile dipertahankan; SHA-256 `dcf6c5586c71b0503d995d1388c0f4ccf3201375728868f9d7c3a563b726524c`.

| Pemeriksaan | Hasil | Bukti |
| --- | --- | --- |
| Dependency installation | PASS, exit 0 | `npm ci --no-audit --no-fund --fetch-retries=0 --fetch-timeout=10000`; 97 packages terpasang |
| Regression tests | PASS, exit 0 | `npm test`; **155 tests, 36 suites, 155 pass, 0 fail, 0 skipped** |
| Render regression tambahan | PASS, exit 0 | `npm run test:ft2-ui --workspace=@ruang-digital/business`; **2 pass, 0 fail** |
| Full monorepo TypeScript | PASS, exit 0 | `npm run typecheck`; termasuk generated Next route types setelah build |
| Owner production build | PASS, exit 0 | `npm run build --workspace=@ruang-digital/owner`; `NEXT_EXPORT` unset |
| Website production build | PASS, exit 0 | `npm run build --workspace=@ruang-digital/website` |
| Production server startup | PASS | `next start` menjadi Ready; build manifests dan BUILD_ID tersedia |
| Unauthorized HTTP smoke | PASS | `GET /login` = 200; GET quotation list/detail dan POST quotation tanpa session = **307 → /login** |
| Static export guard | PASS | Import config dengan `NEXT_EXPORT=true` ditolak |
| Authenticated OWNER browser E2E | NOT_VERIFIED | Tidak tersedia session login OWNER/MFA dalam workspace pengujian |

Build akhir Owner menggunakan URL dan **anon public key** Ruang Digital Dev untuk konfigurasi lokal. Nilai runtime tersebut tidak dicommit. Dua route quotation tercantum pada server app manifest dan tidak terdapat pada daftar halaman prerender; hasil static export/APK tidak dipakai sebagai bukti.

Peringatan yang muncul: npm environment `http-proxy` deprecated dan webpack cache serialisasi string besar. Keduanya tidak menggagalkan instalasi, typecheck, build, atau server startup.

## Audit rahasia dan artefak

- Pemindaian kandidat source mencakup private key, token GitHub/cloud, Supabase secret key, JWT, credential URL, file environment nyata, signing material, dan artefak build/cache.
- **Tidak ditemukan kredensial aktif berprivilege atau artefak terlarang pada kandidat commit.** Hasil ini berlaku untuk pola yang dipindai; bukan audit keamanan aplikasi menyeluruh.
- Bundle lama mengandung JWT dengan role `anon`; bundle dikeluarkan. Tidak ditemukan `service_role` JWT.
- Password `android` pada debug signing adalah nilai default; tidak ada file keystore. Credential URL dalam test settings adalah fixture untuk menguji redaksi error.
- Audit mencakup baseline saat ini dan kandidat akhir; seluruh riwayat Git lama belum dipindai.

## Supabase: tidak ada migration yang dijalankan

Pemeriksaan **read-only** terhadap Ruang Digital Dev mengonfirmasi 13 migration, termasuk FT1 `20261007033000` dan FT2 `20261009161500`.

Seluruh 12 migration lama identik dengan baseline GitHub. File FT2 yang ditambahkan identik dengan arsip Hardened dan hanya melengkapi riwayat source yang sudah diterapkan remote. SQL smoke FT2 disimpan sebagai source; **tidak dieksekusi**.

Tidak ada apply migration, db push/reset, execute SQL, atau mutation data Supabase pada sesi ini.

## Blocker dan langkah berikutnya

Source telah memenuhi instalasi, 155 regression tests, typecheck, dan build. Gate FT2 penuh belum lulus karena alur nyata dengan OWNER ACTIVE belum diuji di browser:

1. List/pencarian, create draft dari client dan lead, edit detail dan item.
2. Issue V1, reload/retry dengan nomor tetap, clone V2 dengan V1 immutable.
3. Cetak draft versus ISSUED dan perlindungan terhadap perubahan belum tersimpan.
4. Otorisasi OWNER dan MFA pada runtime production.

Gunakan session OWNER aktif untuk menjalankan checklist tersebut pada server runtime source hasil integrasi. Jangan membuka FT3 atau deploy production sebelum bukti browser E2E lengkap.

Bukti terstruktur: `docs/verification/FT2_Integration_Evidence.json`. SHA commit dan kecocokan tree/branch diverifikasi setelah penulisan GitHub; lihat commit yang memuat dokumen ini beserta laporan sesi integrasi.
