# Ruang Digital — Batch 3.FT2 Execution Report

**Tanggal:** 9 Oktober 2026 (Asia/Jakarta)
**Ruang lingkup:** Quotation issuance RPC & Owner UI.
**Status akhir:** Backend **APPLIED & VERIFIED**; frontend **SOURCE IMPLEMENTED / NOT YET DEPLOYED**.

## 1. Baseline yang tidak diubah

- `20261007033000_services_quotations_foundation.sql` (FT1) dipertahankan sebagaimana telah diterapkan.
- Tidak menambah tabel domain, role, business status, maupun perubahan ke aturan komersial FT1.
- Database: Supabase proyek `Ruang Digital Dev`.

## 2. Backend FT2 (sudah diterapkan secara remote)

- Migration: `20261009161500_quotation_issuance_rpc.sql`.
- SHA-256: `30ae635c9829219ee5a176d9e8c3e1d8c558f9705f3fb8cbc1c5c23a6d890bf0`.
- Migrasi tercatat dengan versi asli `20261009161500`, nama `quotation_issuance_rpc`.
- `public.issue_quotation_version(uuid)` adalah `SECURITY DEFINER` dengan `search_path=''`.
- Wajib session terautentikasi, profil OWNER ACTIVE, dan workspace quotation yang cocok.
- Mengunci quotation parent dan quotation version sebelum status berubah.
- Penomoran satu kali memakai `private.assign_quotation_number()` (FT1); retry `ISSUED` idempoten.
- Transisi DRAFT -> ISSUED dan pencatatan ke `audit_logs` dilaksanakan dalam satu transaksi.
- `anon` tidak mempunyai hak EXECUTE; `authenticated` punya hak EXECUTE tetapi masih harus memenuhi pemeriksaan OWNER pada RPC.

## 3. Pemeriksaan database aktual

- Riwayat Supabase: **13 migration** (terakhir `20261009161500`).
- SHA-256 yang dihitung dari database sama dengan file sumber.
- Uji PostgreSQL dari sesi `authenticated` OWNER aktif: **PASS**.
- Yang diuji: draft V1, item & subtotal, penerbitan nomor, audit event tunggal, retry tanpa nomor/audit baru, blokir edit pada versi terbit, cloning V2, terbit V2 dengan nomor quotation parent yang sama, penolakan identitas bukan OWNER.
- Seluruh operasi uji dilakukan di dalam transaksi dan `ROLLBACK`; hasil akhir `quotations=0`, audit ISSUE contoh `0`.
- Uji di atas adalah **sekuensial**, bukan uji concurrency multi-koneksi yang berjalan paralel.

## 4. Frontend — implementasi source

- `apps/owner/src/app/(shell)/sales/quotations/page.tsx` mengganti placeholder menjadi daftar + create draft.
- `apps/owner/src/app/(shell)/sales/quotations/[id]/page.tsx` halaman detail penawaran/versi.
- `apps/owner/src/components/sales/QuotationListClient.tsx` daftar, pencarian, statistik, form draft dari client/lead.
- `apps/owner/src/components/sales/QuotationDetailClient.tsx` edit draft scope/terms/timeline, item tambah/ubah/hapus, versi, tombol penerbitan resmi, ringkasan, cetak browser.
- `apps/owner/src/lib/sales/quotations-service.ts` menambah issue RPC wrapper dan daftar latest-version non-N+1.
- `apps/owner/src/lib/sales/actions.ts` menambah Server Action penerbitan.
- `packages/types/src/database.ts` menambah tipe RPC.
- Tidak memakai kredensial service-role pada frontend.

## 5. Pengujian kode

- **151/151** business tests PASS, 36 suites (Node.js native test runner).
- File TypeScript/TSX baru/terubah diperiksa dengan TypeScript parser: **0 parse errors**.
- `npm run typecheck`: **NOT VERIFIED** — pada runtime ini dependensi paket hasil ekspor tidak tersedia sepenuhnya (misalnya type definitions React/Node). Instalasi dependensi belum berhasil.
- `npm run build --workspace=@ruang-digital/owner`: **NOT VERIFIED** karena alasan yang sama.
- Belum ada pembuktian browser end-to-end untuk halaman UI.
- **Frontend belum diunggah ke proyek AI Studio/GitHub dan belum dipublikasikan**; berkas sumber yang diperbarui tersedia dalam ZIP keluaran.
- Asset Android `app/src/main/assets` dari hasil ekspor lama belum dibangun ulang sehingga preview APK lama tidak otomatis mencerminkan UI baru.

## 6. Batas cakupan FT2

Penerbitan `ISSUED` sudah ada. Workflow status lain (`SENT`, `NEGOTIATION`, `ACCEPTED`, dll), pengiriman quotation, PDF resmi bertanda/verifikasi, dan konversi ke order tidak diklaim selesai dalam FT2 ini. Fitur **Cetak/Simpan PDF** adalah pratinjau cetak browser, bukan layanan penerbitan PDF final tersertifikasi.

## 7. Langkah final integrasi

1. Masukkan perubahan sumber ke **project Ruang Digital aktif** tanpa mengganti migrasi FT1 yang sudah terpakai.
2. Di lingkungan dengan dependensi tersedia, jalankan `npm ci`, `npm run test`, `npm run typecheck`, lalu `npm run build --workspace=@ruang-digital/owner`.
3. Uji halaman `/sales/quotations` dan `/sales/quotations/[id]` dengan OWNER aktif; verifikasi create/edit/issue/clone dan reload.
4. Publikasikan Owner App hanya jika pemeriksaan UI tersebut PASS.
5. Tidak perlu menerapkan ulang FT2 ke Supabase: migration sudah tercatat.

**Tidak ada kewajiban input password dalam berkas proyek.**

## 8. Frontend hardening lanjutan (Integration Gate, 9 Oktober 2026)

Snapshot frontend FT2 diperbaiki tanpa perubahan database:
- pemilihan client dan lead tidak saling memblokir ketika satu sumber CRM gagal dimuat;
- kegagalan network pada create/issue tidak diberi pesan palsu bahwa transaksi pasti dibatalkan;
- tombol issue versi DRAFT menolak perubahan komersial dan item yang belum disimpan;
- navigasi dengan perubahan draft lokal meminta konfirmasi;
- cetak DRAFT diberi tanda bukan dokumen resmi dan menampilkan penerima quotation dari CRM.

`npm test`: **155 PASS, 36 suites** (4 pengujian tambahan merupakan kontrak wiring frontend berbasis inspeksi source, bukan browser E2E). Pemeriksaan sintaks source terkait tidak menemukan parse error. Full TypeScript typecheck, build Next.js, integrasi workspace AI Studio, dan browser E2E **tetap NOT VERIFIED** karena dependensi React/Next tidak tersedia pada snapshot runtime; koneksi npm registry gagal `EAI_AGAIN`. Lihat `docs/Batch_3_FT2_Frontend_Integration_Gate.md`.

**Tidak ada perubahan SQL atau penambahan migration.**
