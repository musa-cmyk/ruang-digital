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
  { code: 'W-5', name: 'Rumah makan', for: 'Restoran, warung nasi, dan kafe', service: 'website', page: 'rumah-makan',
    includes: ['Menu dan paket makan', 'Pesan meja', 'Tema siang dan malam', 'Jam buka dan lokasi'], changes: ['Nama, logo, dan foto', 'Menu dan harga', 'Area duduk'] },
  { code: 'W-6', name: 'Toko roti', for: 'Bakery, kue rumahan, dan kelas memasak', service: 'website', also: ['kasir'], page: 'toko-roti',
    includes: ['Daftar roti dan kue', 'Jadwal kelas', 'Langganan mingguan', 'Form pesanan', 'Tulisannya bisa bahasa Indonesia'], changes: ['Produk dan harga', 'Nama, warna, dan foto'] },
  { code: 'W-7', name: 'Barbershop', for: 'Barbershop, salon, dan perawatan rambut', service: 'website', page: 'barbershop',
    includes: ['Model rambut bernomor', 'Pilih kursi dan barber', 'Karcis booking', 'Tiga pilihan warna'], changes: ['Nama, logo, dan foto', 'Harga dan cabang', 'Jadwal barber'] },
  { code: 'W-8', name: 'Rental mobil', for: 'Sewa mobil, motor, dan bus', service: 'website', page: 'rental-mobil',
    includes: ['Daftar mobil dan tarif', 'Hitung biaya sewa', 'Syarat sewa', 'Pesan lewat WhatsApp'], changes: ['Mobil, foto, dan tarif', 'Nama, logo, dan kota', 'Syarat dan layanan'] },
  { code: 'W-9', name: 'Kos bulanan', for: 'Kos, kontrakan, dan homestay', service: 'website', page: 'kos-bulanan',
    includes: ['Kamar kosong di gambar rumah', 'Tipe dan harga kamar', 'Jadwalkan survei', 'Peta sekitar'], changes: ['Jumlah dan tipe kamar', 'Alamat dan fasilitas', 'Nama dan foto'] },
  { code: 'W-10', name: 'Booking lapangan', for: 'Mini soccer, futsal, dan badminton', service: 'website', page: 'booking-lapangan',
    includes: ['Jadwal jam kosong', 'Hitung harga dan DP', 'Paket main rutin', 'Tema terang dan gelap'], changes: ['Lapangan dan jam', 'Harga', 'Nama, logo, dan foto'] },
  { code: 'W-11', name: 'Jual dan sewa properti', for: 'Agen rumah, tanah, dan ruko', service: 'website', page: 'jual-sewa-properti',
    includes: ['Cari menurut kota dan harga', 'Simulasi KPR', 'Isi tiap properti', 'Hubungi lewat WhatsApp'], changes: ['Daftar properti', 'Kota dan harga', 'Nama, logo, dan warna'] },
  { code: 'W-12', name: 'Open trip', for: 'Biro wisata dan penyedia trip', service: 'website', page: 'open-trip',
    includes: ['Pilih tujuan dan tanggal', 'Hitung biaya peserta', 'Hitung uang kembali', 'Tanya jawab'], changes: ['Tujuan, jadwal, dan harga', 'Aturan batal', 'Nama dan maskot'] },
  { code: 'W-13', name: 'Klinik gigi', for: 'Klinik, praktik dokter, dan perawatan', service: 'website', page: 'klinik-gigi',
    includes: ['Daftar layanan dan harga', 'Banding sebelum dan sesudah', 'Profil dokter', 'Pilih hari dan jam', 'Tulisannya bisa bahasa Indonesia'], changes: ['Layanan, harga, dan dokter', 'Nama, warna, dan foto'] },
  { code: 'W-14', name: 'Profil sekolah', for: 'Sekolah, madrasah, dan kursus', service: 'website', also: ['sekolah'], page: 'profil-sekolah',
    includes: ['Denah kampus berjalan', 'Ekskul dan prestasi', 'Jadwal dan biaya masuk', 'Kartu calon murid'], changes: ['Nama, logo, dan foto', 'Program dan biaya', 'Tanggal pendaftaran'] },
  { code: 'K-2', name: 'Kasir dan pembukuan', for: 'Toko yang butuh laporan keuangan', service: 'kasir', page: 'kasir-pembukuan',
    includes: ['Kasir dan transaksi', 'Barang dan stok', 'Jurnal dan buku besar', 'Laba rugi dan neraca'], changes: ['Daftar barang dan harga', 'Nama toko dan nota', 'Pajak dan daftar akun'] },
];
/** Models whose files are sold on their own. The others are examples for a commissioned job. */
export const TEMPLATE_CODES = ['W-5', 'W-7', 'W-12', 'W-14', 'W-8', 'W-10', 'W-9', 'W-11', 'W-6', 'W-13', 'T-2', 'W-4', 'E-1', 'K-2'];
export const findModel = (code: string | null | undefined) => MODELS.find((model) => model.code.toLowerCase() === code?.toLowerCase());
export const modelsFor = (service: string) => MODELS.filter((model) => service === 'lainnya' || model.service === service || model.also?.some((item) => item === service));
