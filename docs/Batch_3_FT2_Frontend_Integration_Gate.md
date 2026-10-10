# Ruang Digital — Batch 3.FT2 Frontend Integration Gate

**Pembaruan 10 Oktober 2026:** dependency installation, 155 regression tests,
2 render tests tambahan, full monorepo typecheck, serta production build Owner
dan Website telah PASS. HTTP tanpa login dialihkan ke `/login`. Status gate penuh
tetap BLOCKED sampai authenticated OWNER browser E2E lulus. Bagian bertanggal
9 Oktober di bawah adalah catatan snapshot sebelumnya, digantikan oleh hasil di
`Batch_3_FT2_GitHub_Integration_Report.md` dan `verification/FT2_Integration_Evidence.json`.

**Tanggal:** 2026-10-09 (Asia/Jakarta)
**Sasaran:** Integrasi UI quotation ke Owner App aktif; **bukan** migrasi SQL baru.
**Database:** `Ruang Digital Dev`, telah memuat FT1 `20261007033000` dan FT2 `20261009161500`.

## 1. Hal yang telah dilakukan pada source snapshot

- Halaman `/sales/quotations` menampilkan daftar, pencarian, dan pembuatan draft.
- Halaman `/sales/quotations/[id]` mengelola rincian versi, item, dan penerbitan resmi.
- Perbaikan: gangguan daftar `leads` tidak menonaktifkan pembuatan draft dari `clients`, dan sebaliknya.
- Perbaikan: kegagalan jaringan saat membuat draft maupun menerbitkan penawaran **tidak diasumsikan sebagai rollback**. UI meminta pengecekan status terbaru sebelum retry.
- Perbaikan: penerbitan diblokir ketika ada rincian/item yang belum disimpan; navigasi antarversi mengonfirmasi pembuangan perubahan lokal.
- Perbaikan: pratinjau draft yang dicetak jelas bertanda **DRAFT — BELUM DITERBITKAN RESMI** dan menampilkan nama penerima dari CRM.
- Tidak ada SQL baru atau perubahan pada migration FT1/FT2 yang telah diterapkan.

## 2. Pemeriksaan yang berhasil

- `npm test`: **155 PASS, 36 suites**, termasuk empat regresi integrasi frontend baru (pengujian statis kontrak UI).
- Pemeriksaan parsing sintaks `.ts`/`.tsx` pada file terkait: tidak ditemukan syntax diagnostics.
- Database FT2: diterapkan dan diuji PostgreSQL pada tahap sebelumnya; tidak diuji/ditulis ulang pada integration gate ini.

## 3. Pemeriksaan yang BELUM selesai

- `npm run typecheck`: **NOT VERIFIED**. Snapshot lokal tidak memiliki dependensi React/Next/Node TypeScript lengkap; registry npm tidak dapat dijangkau (`EAI_AGAIN`).
- `npm run build --workspace=@ruang-digital/owner`: **NOT VERIFIED** sampai dependensi lengkap tersedia.
- Browser UI E2E dengan akun OWNER dan session cookies: **NOT VERIFIED**.
- Sinkronisasi ke proyek AI Studio aktif: **NOT VERIFIED**. ZIP/source snapshot bukan workspace AI Studio. GitHub yang terhubung belum memperlihatkan repository Ruang Digital.

**Jangan menandai integration gate sebagai PASS penuh sebelum ketiga pemeriksaan typecheck/build/browser dan sinkronisasi selesai.**

## 4. Langkah satu kali pada workspace aplikasi AKTIF

1. Gunakan berkas di `RuangDigital_Batch3_FT2_Integration_Hardened_Patch.zip`. Merge berdasarkan **path relatif**, jangan timpa source yang telah berubah secara bersamaan tanpa membandingkan diff.
2. Jangan jalankan ulang `20261007033000` ataupun `20261009161500`: Supabase remote sudah memiliki kedua migration.
3. Pastikan Owner App memakai runtime **Next.js server/SSR**. Jangan pakai `NEXT_EXPORT=true` sebagai deployment FT2; static export dan APK WebView assets tidak menjalankan Server Actions atau dynamic authenticated routes.
4. Pastikan lingkungan runtime mempunyai `NEXT_PUBLIC_SUPABASE_URL` dan **publishable/anon** key saja sesuai kontrak lama. Jangan memasukkan password database, service-role atau kunci rahasia ke kode frontend.
5. Jalankan sekali pada root monorepo:

```bash
npm ci
npm test
npm run typecheck
npm run build --workspace=@ruang-digital/owner
```

6. Jika semua PASS, uji dua route di browser dengan **OWNER ACTIVE**:
   - Daftar quotation dan pencarian; buat draft dari client dan lead aktif.
   - Simpan syarat/ruang lingkup; tambah, edit, hapus item; cek subtotal/diskon.
   - Pastikan perubahan yang belum disimpan tidak dapat diterbitkan tanpa konfirmasi/simpan.
   - Terbitkan V1; cek nomor tetap setelah reload dan retry.
   - Buat V2 dari V1; pastikan nomor parent tetap, V1 immutable, V2 draft dapat diedit.
   - Cetak draft: tampil penanda DRAFT; versi ISSUED: nomor dan penerima tampil.
   - Uji akses tanpa login: tidak boleh membaca/menulis atau menerbitkan penawaran.
7. Deploy Owner App dengan mekanisme server-side yang sudah ditetapkan hanya setelah semua pemeriksaan lulus.

## 5. Ketentuan jika pengujian gagal

- Laporkan file/command, exit code, dan error paling awal; perbaiki hanya penyebabnya.
- Jangan membuat migration tambahan untuk memperbaiki error TypeScript/React atau build Next.js.
- Jangan mengubah aturan penomoran maupun menerapkan ulang FT2 untuk menyelesaikan kegagalan UI.
- Jangan membuka batch setelah FT2 sebelum integration gate ini selesai.

## 6. Definition of Done

FT2 frontend baru dinyatakan **INTEGRATED & VERIFIED** bila patch terpasang pada workspace aktif, `npm test`, `npm run typecheck`, build Next production, dan browser E2E seluruhnya PASS; versi yang benar berjalan di Owner App server tanpa static export.
