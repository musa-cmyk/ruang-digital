# Karya: dari GitHub ke situs, lewat chat

Musa cukup menulis di chat. Asisten yang mengerjakan langkahnya.

| Musa menulis | Yang dikerjakan |
|---|---|
| "Tambahkan aplikasi X" | Tambah X di `karya.json`, push, robot memotret, periksa gambarnya, pasang, lalu isi teksnya |
| "Foto ulang Bedugin" | Jalankan robot, periksa, ganti gambarnya, tayangkan situs |
| "Sembunyikan / tampilkan Konverta" | Ubah `is_published`; situs ikut dalam 5 menit, tanpa tayang ulang |
| "Ganti cerita Jaitke jadi …" | Ubah `summary`; situs ikut dalam 5 menit |

Musa juga bisa melakukan semuanya, kecuali memotret, dari menu **Karya** di aplikasi kontrol.

## Bagian-bagiannya

1. `karya.json`: daftar situs dan aplikasi Android, beserta tombol yang ditekan sebelum difoto.
2. `.github/workflows/foto-karya.yml`: robot foto. Jalan saat isi folder ini berubah di `feat/website-publik` atau `main`. Situs dibuka dengan Chromium, APK rilis terbaru dipasang di HP virtual.
3. Cabang `karya-foto`: hasilnya. `jadi/` siap pakai, `mentah/` foto asli, `android.txt` dan `web.txt` catatan kegagalan. Cabang ini ditimpa setiap kali robot jalan.
4. `apps/website/public/karya/<slug>.webp` (laptop) dan `<slug>-hp.webp` (HP): gambar yang dipakai situs. Setelah menggantinya, jalankan `python3 karya/bagikan.py` untuk gambar pratinjau saat tautannya dibagikan. Disalin ke sini hanya setelah dilihat.
5. Tabel `portfolio_items`: judul, jenis, ringkasan, cerita (`story_problem`, `story_built`, `story_result`), tautan, dan status tampil. `image_path` berisi `karya/<slug>.webp`, `phone_image_path` berisi `karya/<slug>-hp.webp`.

Langkah Android: `buka`, `foto`, `ketuk:Teks`, `tulis:Teks`, `tunggu:Teks`, `jeda:detik`, `gulir`, `gulir-atas`, `kembali`, `siapkan-gambar` (menaruh pemandangan.jpg di HP), `kirim-teks:Teks`. Paling banyak tiga foto dipakai.

## Aturan

- Lihat setiap gambar sebelum dipasang. Tidak boleh ada nama, nomor, foto, atau data orang sungguhan.
- Karya milik klien atau sekolah hanya ditampilkan setelah pemiliknya mengizinkan (`client_allowed`).
- Karya khusus pelanggan (TB Putra SR, IQRAapp) ditampilkan tanpa tautan: `live_url` kosong, dan ceritanya menyebut bahwa aplikasinya tidak dibagikan.
- TB Putra SR difoto dari uji layarnya sendiri dengan data karangan, bukan dari akun toko.
- Pesan commit berisi `[situs saja]` membuat robot melewati aplikasi Android.
- Lakubun: gambarnya disusun dari contoh layar di `docs/gambar` repo lakubun (data contoh), karena aplikasinya meminta login Google.
- Capy Journal: gambarnya disusun dari contoh layar di `docs/gambar` repo capy-journal (data karangan), karena halaman depannya meminta login.
- IQRAapp digambar robotnya sendiri di cabang `foto/karya` repo IQRAapp (data karangan); hasilnya di cabang `hasil-foto`.
- Repo privat tidak difoto dan tidak disebut di situs tanpa persetujuan Musa.
- Robot tidak menyimpan kata sandi. Aplikasi yang perlu login tidak bisa difoto dengan cara ini.
