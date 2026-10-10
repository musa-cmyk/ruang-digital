# Ruang Digital — Batch 3.FT2 Integration Hardened Patch

**Tujuan:** sinkronisasi frontend FT2 ke workspace monorepo Next.js aktif, tanpa menyentuh backend migration yang sudah terpasang.

Patch ini merupakan gabungan lengkap perubahan FT2 terhadap ekspor `app-ruang-digital (3).zip`, termasuk empat perbaikan frontend dalam sesi ini. Semua path pada ZIP relatif ke root monorepo; **jangan** menyalin ulang seluruh ZIP ke proyek tanpa membandingkan perubahan workspace aktif.

**Hasil pengujian snapshot:** 155 business/static-contract tests PASS; local module import + TypeScript parser checks PASS. Typecheck penuh dan Next.js production build **NOT VERIFIED** karena dependencies Next/React/Node belum terinstal dan npm registry tidak dapat diakses (`EAI_AGAIN`). Tidak ada uji browser E2E.

**Backend remote:** FT1 `20261007033000` dan FT2 `20261009161500` sudah diterapkan. **Jangan jalankan ulang migration atau db reset.**

## Merge dan test di workspace aktif

1. Buka isi ZIP; merge hanya berkas yang berubah menurut diff ke path yang sama.
2. Pastikan deployment target berupa Next.js server-side (bukan `NEXT_EXPORT=true`, bukan aset offline WebView/Android).
3. Atur hanya Supabase URL dan publishable/anon key pada environment runtime sesuai `.env.example`; **jangan** letakkan database password atau `service_role` dalam frontend.
4. Jalankan dari root monorepo:

```bash
npm ci
npm test
npm run typecheck
npm run build --workspace=@ruang-digital/owner
```

5. Uji dua route `/sales/quotations` dan `/sales/quotations/[id]` sebagai OWNER ACTIVE; uji create/edit/issue/retry/clone/print dan akses tanpa izin. Jangan nyatakan frontend PASS tanpa typecheck, build, dan uji browser.
6. Baca `docs/Batch_3_FT2_Frontend_Integration_Gate.md` untuk matriks checklist dan kriteria selesai.
