/**
 * @file packages/business/src/pricing.ts
 * @description The fixed prices and terms the OWNER approved on 28 December 2026. Shown on the site and agreed to in the order form.
 */

/** Change this date together with any price or term below: the order form records which version a client agreed to. */
export const TERMS_VERSION = '2026-12-28';

export const RUSH = { percent: 25, minimum: 100_000 } as const;
export const DOWN_PAYMENT = 50;
export const FREE_REVISIONS = 2;
export const WARRANTY_DAYS = 30;

export interface PriceLine { name: string; price: number; unit?: string; about: string }

/** Not negotiable. */
export const FIXED_PRICES: PriceLine[] = [
  { name: 'Website satu halaman', price: 300_000, about: 'Memakai salah satu model yang ada. Tulisan dan foto dari kamu.' },
  { name: 'Website profil', price: 750_000, about: 'Sampai lima halaman, misalnya beranda, tentang, layanan, galeri, dan kontak.' },
  { name: 'Tambah satu halaman', price: 50_000, unit: 'per halaman', about: 'Untuk website yang sedang kami kerjakan atau sudah jadi.' },
  { name: 'Revisi tambahan', price: 50_000, unit: 'per sesi', about: 'Setelah dua revisi gratis terpakai. Satu sesi boleh berisi beberapa perubahan sekaligus.' },
  { name: 'Perawatan website', price: 150_000, unit: 'per bulan', about: 'Boleh tidak diambil. Isi perawatannya tertulis di penawaran.' },
];
/** The final amount depends on the contents and is written in the quotation. */
export const STARTING_PRICES: PriceLine[] = [
  { name: 'Aplikasi dari Google Sheets', price: 750_000, about: 'Absensi, nilai, kas, atau catatan lain yang datanya tetap di Google Sheets.' },
  { name: 'Aplikasi web khusus', price: 2_000_000, about: 'Kasir, stok, atau aplikasi lain yang dibuat mengikuti cara kerjamu.' },
  { name: 'Toko online', price: 2_500_000, about: 'Katalog, keranjang, dan pesanan pembeli di satu tempat.' },
];

export const TERMS = [
  { title: 'Uang muka 50%', text: 'Pengerjaan dimulai setelah uang muka diterima. Sisanya dilunasi sebelum serah terima.' },
  { title: 'Dua kali revisi gratis', text: 'Revisi berarti mengubah yang sudah disepakati. Permintaan fitur atau halaman baru dihitung terpisah.' },
  { title: 'Pengerjaan kilat tambah 25%', text: 'Paling sedikit Rp100.000, dan hanya kalau jadwalnya memungkinkan. Tanyakan dulu sebelum memesan.' },
  { title: 'Garansi perbaikan 30 hari', text: 'Kesalahan dari pekerjaan kami diperbaiki gratis selama 30 hari setelah serah terima.' },
  { title: 'Kalau kamu membatalkan', text: 'Sebelum dikerjakan, 50% dari uang muka dikembalikan. Kalau sudah dikerjakan, pengembaliannya dibahas sesuai pekerjaan yang sudah jadi.' },
  { title: 'Domain mengikuti harga penyedia', text: 'Biaya domain dan server berbayar kamu yang menanggung, dan ditulis di penawaran.' },
] as const;

export const rupiah = (value: number) => `Rp${value.toLocaleString('id-ID')}`;
