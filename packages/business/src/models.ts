/**
 * @file packages/business/src/models.ts
 * @description Example models a client can point at. All of them use made-up data and are marked as examples on the site.
 */

import type { WebsiteServiceId } from './website-inquiry';

export interface Model { code: string; name: string; for: string; service: WebsiteServiceId; also?: WebsiteServiceId[]; includes: string[]; changes: string[] }

export const MODELS: Model[] = [
  { code: 'W-1', name: 'Website usaha makanan', for: 'Katering, warung, dan kue rumahan', service: 'website',
    includes: ['Daftar menu dan harga', 'Cara pesan', 'Area antar dan jam buka', 'Tombol WhatsApp'], changes: ['Nama, logo, dan warna', 'Menu dan foto', 'Urutan bagian'] },
  { code: 'W-2', name: 'Website profil jasa', for: 'Servis, bengkel, dan jasa panggilan', service: 'website',
    includes: ['Daftar layanan', 'Wilayah yang dilayani', 'Jaminan pekerjaan', 'Tanya jawab'], changes: ['Nama, logo, dan warna', 'Layanan dan wilayah', 'Isi tanya jawab'] },
  { code: 'W-3', name: 'Website acara', for: 'Pelatihan, seminar, dan kegiatan sekolah', service: 'website',
    includes: ['Tanggal dan tempat', 'Susunan acara', 'Form pendaftaran', 'Yang perlu dibawa'], changes: ['Nama dan warna acara', 'Susunan acara', 'Isian pendaftaran'] },
  { code: 'T-1', name: 'Katalog toko', for: 'Kerajinan, pakaian, dan barang jadi', service: 'kasir', also: ['website'],
    includes: ['Daftar barang dan jenisnya', 'Keranjang belanja', 'Pesanan dikirim ke WhatsApp'], changes: ['Barang, harga, dan foto', 'Nama, logo, dan warna', 'Jenis barang'] },
  { code: 'K-1', name: 'Kasir toko', for: 'Toko bangunan, kelontong, dan warung', service: 'kasir',
    includes: ['Nota belanja', 'Hitung kembalian', 'Penjualan hari ini'], changes: ['Daftar barang dan harga', 'Bentuk nota', 'Catatan stok atau utang'] },
  { code: 'S-1', name: 'Absensi kelas', for: 'Wali kelas dan guru', service: 'sekolah',
    includes: ['Tandai kehadiran siswa', 'Rekap langsung jadi', 'Daftar yang tidak hadir'], changes: ['Nama kelas dan siswa', 'Pilihan kehadiran', 'Rekap per minggu atau bulan'] },
];
export const findModel = (code: string | null | undefined) => MODELS.find((model) => model.code.toLowerCase() === code?.toLowerCase());
export const modelsFor = (service: string) => MODELS.filter((model) => service === 'lainnya' || model.service === service || model.also?.some((item) => item === service));
