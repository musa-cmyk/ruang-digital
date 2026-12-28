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

export type PriceArt = 'one' | 'five' | 'plus' | 'revise' | 'care' | 'sheet' | 'app' | 'shop';
export interface PriceLine { name: string; art: PriceArt; price: number; unit?: string; about: string }

/** Not negotiable. */
export const FIXED_PRICES: PriceLine[] = [
  { name: 'Website satu halaman', art: 'one', price: 300_000, about: 'Dari salah satu model. Tulisan dan foto darimu.' },
  { name: 'Website profil', art: 'five', price: 750_000, about: 'Sampai lima halaman.' },
  { name: 'Tambah satu halaman', art: 'plus', price: 50_000, unit: 'per halaman', about: 'Bisa menyusul kapan saja.' },
  { name: 'Revisi tambahan', art: 'revise', price: 50_000, unit: 'per sesi', about: 'Setelah dua revisi gratis. Satu sesi boleh beberapa perubahan.' },
  { name: 'Perawatan website', art: 'care', price: 150_000, unit: 'per bulan', about: 'Boleh tidak diambil. Isinya tertulis di penawaran.' },
];
/** The final amount depends on the contents and is written in the quotation. */
export const STARTING_PRICES: PriceLine[] = [
  { name: 'Aplikasi dari Google Sheets', art: 'sheet', price: 750_000, about: 'Absensi, nilai, atau kas.' },
  { name: 'Aplikasi web khusus', art: 'app', price: 2_000_000, about: 'Kasir, stok, atau lainnya.' },
  { name: 'Toko online', art: 'shop', price: 2_500_000, about: 'Katalog, keranjang, dan pesanan.' },
];

/** Files only: the buyer changes the contents. Paid in full before the files are sent. */
export const TEMPLATE_PRICES = { one: 25_000, all: 99_000 } as const;
/** Digital invitations start here. A free one with a watermark comes beside it. */
export const INVITATION_FROM = 20_000;

export const TERMS = [
  { title: 'Uang muka 50%', text: 'Pengerjaan dimulai setelah uang muka diterima. Sisanya dilunasi sebelum serah terima.' },
  { title: 'Dua kali revisi gratis', text: 'Revisi berarti mengubah yang sudah disepakati. Permintaan fitur atau halaman baru dihitung terpisah.' },
  { title: 'Pengerjaan kilat tambah 25%', text: 'Paling sedikit Rp100.000, dan hanya kalau jadwalnya memungkinkan. Tanyakan dulu sebelum memesan.' },
  { title: 'Garansi perbaikan 30 hari', text: 'Kesalahan dari pekerjaan kami diperbaiki gratis selama 30 hari setelah serah terima.' },
  { title: 'Kalau kamu membatalkan', text: 'Sebelum dikerjakan, 50% dari uang muka dikembalikan. Kalau sudah dikerjakan, pengembaliannya dibahas sesuai pekerjaan yang sudah jadi.' },
  { title: 'Domain mengikuti harga penyedia', text: 'Biaya domain dan server berbayar kamu yang menanggung, dan ditulis di penawaran.' },
] as const;

export const rupiah = (value: number) => `Rp${value.toLocaleString('id-ID')}`;
