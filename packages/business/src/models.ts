/**
 * @file packages/business/src/models.ts
 * `page` names a complete page in apps/website/public/contoh/template, which runs in a frame of its own.
 * @description Example models a client can point at. All of them use made-up data and are marked as examples on the site.
 */

import type { WebsiteServiceId } from './website-inquiry';

export interface Model { code: string; name: string; for: string; service: WebsiteServiceId; also?: WebsiteServiceId[]; includes: string[]; changes: string[]; page?: string }

export const MODELS: Model[] = [
  { code: 'W-1', name: 'Website usaha makanan', for: 'Katering, warung, dan kue rumahan', service: 'website',
    includes: ['Daftar menu dan harga', 'Cara pesan', 'Area antar dan jam buka', 'Tombol WhatsApp'], changes: ['Nama, logo, dan warna', 'Menu dan foto', 'Urutan bagian'] },
  { code: 'W-2', name: 'Website profil jasa', for: 'Servis, bengkel, dan jasa panggilan', service: 'website',
    includes: ['Daftar layanan', 'Wilayah yang dilayani', 'Jaminan pekerjaan', 'Tanya jawab'], changes: ['Nama, logo, dan warna', 'Layanan dan wilayah', 'Isi tanya jawab'] },
  { code: 'W-3', name: 'Website acara', for: 'Pelatihan, seminar, dan kegiatan sekolah', service: 'website',
    includes: ['Tanggal dan tempat', 'Susunan acara', 'Form pendaftaran', 'Yang perlu dibawa'], changes: ['Nama dan warna acara', 'Susunan acara', 'Isian pendaftaran'] },
  { code: 'T-1', name: 'Katalog toko', for: 'Kerajinan, pakaian, dan barang jadi', service: 'kasir', also: ['website'],
    includes: ['Daftar barang dan jenisnya', 'Keranjang belanja', 'Pesanan dikirim ke WhatsApp'], changes: ['Barang, harga, dan foto', 'Nama, logo, dan warna', 'Jenis barang'] },
  { code: 'T-2', name: 'Etalase produk perawatan', for: 'Skincare, sabun, dan produk rumahan', service: 'kasir', also: ['website'], page: 'rak-perawatan',
    includes: ['Foto pembuka berganti sendiri', 'Rak produk dan isi tiap barang', 'Tas belanja', 'Pesan lewat WhatsApp'], changes: ['Produk, harga, dan gambar', 'Nama, logo, dan warna', 'Tujuan tombol pesan'] },
  { code: 'W-4', name: 'Halaman tokoh dan cerita', for: 'Maskot, buku cerita, film pendek, dan gim', service: 'website', page: 'penjaga-suluh',
    includes: ['Cahaya mengikuti jari', 'Kisah lima adegan', 'Hujan dan kilat', 'Lentera yang bisa dinyalakan'], changes: ['Tokoh dan namanya', 'Foto dan isi cerita', 'Warna dan tulisan'] },
  { code: 'E-1', name: 'Kumpulan efek gerak', for: 'Tambahan untuk website yang ingin lebih hidup', service: 'website', also: ['template'], page: 'efek-gerak',
    includes: ['Huruf berisi foto', 'Jejak dan tumpukan foto', 'Sebelum dan sesudah', 'Lingkaran dan bilah berputar'], changes: ['Kata dan gambar', 'Warna', 'Efek mana yang dipakai'] },
  { code: 'K-1', name: 'Kasir toko', for: 'Toko bangunan, kelontong, dan warung', service: 'kasir', page: 'kasir-warung',
    includes: ['Kasir dan struk', 'Stok barang', 'Catatan bon', 'Riwayat dan laporan'], changes: ['Daftar barang dan harga', 'Bentuk nota', 'Catatan stok atau utang'] },
  { code: 'S-1', name: 'Absensi kelas', for: 'Wali kelas dan guru', service: 'sekolah', page: 'absensi-kelas',
    includes: ['Absensi harian', 'Rekap 20 hari', 'Catatan tiap siswa', 'Pesan untuk orang tua'], changes: ['Nama kelas dan siswa', 'Pilihan kehadiran', 'Rekap per minggu atau bulan'] },
];
export const findModel = (code: string | null | undefined) => MODELS.find((model) => model.code.toLowerCase() === code?.toLowerCase());
export const modelsFor = (service: string) => MODELS.filter((model) => service === 'lainnya' || model.service === service || model.also?.some((item) => item === service));
