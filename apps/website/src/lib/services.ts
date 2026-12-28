import type { WebsiteServiceId } from '@ruang-digital/business';

export interface Service {
  id: WebsiteServiceId;
  title: string;
  /** A photograph in public/foto. */
  photo: string;
  summary: string;
  fits: string;
  includes: string[];
}

export const SERVICES: Service[] = [
  {
    id: 'website',
    title: 'Pembuatan website',
    photo: 'laptop',
    summary: 'Website yang menjelaskan usahamu dengan jelas dan memudahkan orang menghubungimu.',
    fits: 'Usaha, sekolah, komunitas, dan profil pribadi.',
    includes: ['Halaman profil, produk, atau layanan', 'Tampilan yang pas di HP dan laptop', 'Tombol WhatsApp dan form kontak', 'Pengaturan domain dan hosting'],
  },
  {
    id: 'kasir',
    title: 'Aplikasi kasir dan web toko',
    photo: 'baut',
    summary: 'Catat penjualan, stok, dan harga di satu tempat, tanpa menyalin dari buku ke buku.',
    fits: 'Toko bangunan, kelontong, dan usaha dengan banyak barang.',
    includes: ['Transaksi kasir dan struk', 'Daftar barang, stok, dan harga', 'Katalog yang bisa dibuka pembeli', 'Ringkasan penjualan'],
  },
  {
    id: 'sekolah',
    title: 'Aplikasi sekolah dan Apps Script',
    photo: 'sma',
    summary: 'Absensi, nilai, dan administrasi kelas yang jalan di Google Sheets atau aplikasi web.',
    fits: 'Guru, wali kelas, dan tata usaha sekolah.',
    includes: ['Absensi dan rekap otomatis', 'Pengolahan nilai', 'Kas dan tabungan kelas', 'Otomasi Google Sheets dan Forms'],
  },
  {
    id: 'template',
    title: 'Template dan produk digital',
    photo: 'toko-anyam',
    summary: 'Mulai dari template, lalu ganti nama, warna, foto, dan isinya sesuai kebutuhanmu.',
    fits: 'Yang ingin mulai dengan kebutuhan sederhana.',
    includes: ['Template website', 'Template spreadsheet', 'Panduan pemakaian', 'Penyesuaian isi bila diperlukan'],
  },
];
