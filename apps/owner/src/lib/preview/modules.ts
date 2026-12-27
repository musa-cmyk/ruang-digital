/** Designs of menus that do not work yet. Every name and number here is invented. */
export interface PreviewConfig {
  title: string;
  purpose: string;
  action?: string;
  figures: Array<[label: string, value: string]>;
  chart?: Array<{ name: string; values: number[] }>;
  columns: string[];
  rows: string[][];
}

export const PREVIEWS = {
  orders: {
    title: 'Orders',
    purpose: 'Kesepakatan kerja setelah penawaran disetujui klien.',
    action: 'Buat order',
    figures: [['Order aktif', '2'], ['Nilai kontrak', 'Rp 8.500.000'], ['Selesai tahun ini', '5']],
    columns: ['Nomor', 'Klien', 'Nilai', 'Jadwal bayar', 'Status'],
    rows: [
      ['ORD-0003', 'Toko Contoh', 'Rp 3.500.000', '50% di awal, 50% akhir', 'Aktif'],
      ['ORD-0002', 'Sekolah Contoh', 'Rp 5.000.000', '3 termin', 'Aktif'],
      ['ORD-0001', 'Warung Contoh', 'Rp 1.500.000', 'Lunas di awal', 'Selesai'],
    ],
  },
  requests: {
    title: 'Requests',
    purpose: 'Revisi, perbaikan, dan permintaan tambahan dari klien.',
    action: 'Catat permintaan',
    figures: [['Menunggu dikerjakan', '3'], ['Revisi terpakai', '2 dari 3'], ['Tambahan berbayar', '1']],
    columns: ['Permintaan', 'Proyek', 'Jenis', 'Biaya', 'Status'],
    rows: [
      ['Ganti warna tombol', 'Website Toko Contoh', 'Revisi', 'Termasuk', 'Dikerjakan'],
      ['Total belanja salah hitung', 'Kasir Contoh', 'Perbaikan', 'Gratis', 'Baru'],
      ['Tambah halaman galeri', 'Website Toko Contoh', 'Tambahan', 'Rp 400.000', 'Menunggu setuju'],
    ],
  },
  'credit-notes': {
    title: 'Credit Notes',
    purpose: 'Koreksi untuk invoice yang terlanjur terbit.',
    action: 'Buat koreksi',
    figures: [['Koreksi tahun ini', '1'], ['Total koreksi', 'Rp 200.000']],
    columns: ['Nomor', 'Invoice', 'Klien', 'Alasan', 'Jumlah'],
    rows: [
      ['CN-0001', 'INV-0004', 'Toko Contoh', 'Diskon menyusul', 'Rp 200.000'],
    ],
  },
  products: {
    title: 'Products',
    purpose: 'Situs dan aplikasi yang sudah dipakai klien.',
    action: 'Tambah produk',
    figures: [['Produk aktif', '4'], ['Dalam masa garansi', '2'], ['Domain segera habis', '1']],
    columns: ['Produk', 'Klien', 'Alamat', 'Garansi sampai', 'Status'],
    rows: [
      ['Website Toko Contoh', 'Toko Contoh', 'toko.contoh.test', '20 Jan 2027', 'Aktif'],
      ['Aplikasi kasir', 'Warung Contoh', 'kasir.contoh.test', 'Selesai', 'Aktif'],
      ['Absensi kelas', 'Sekolah Contoh', 'absen.contoh.test', '5 Feb 2027', 'Aktif'],
    ],
  },
  contracts: {
    title: 'Contracts',
    purpose: 'Kontrak dan masa berlakunya.',
    action: 'Buat kontrak',
    figures: [['Berlaku', '3'], ['Berakhir 30 hari lagi', '1']],
    columns: ['Nomor', 'Klien', 'Mulai', 'Berakhir', 'Status'],
    rows: [
      ['KTR-0003', 'Sekolah Contoh', '1 Jan 2026', '31 Des 2026', 'Segera berakhir'],
      ['KTR-0002', 'Toko Contoh', '10 Agu 2026', '10 Agu 2027', 'Berlaku'],
    ],
  },
  maintenance: {
    title: 'Maintenance',
    purpose: 'Perawatan rutin yang dibayar klien.',
    action: 'Tambah jadwal',
    figures: [['Klien berlangganan', '2'], ['Jatuh tempo bulan ini', '1'], ['Pemasukan rutin', 'Rp 300.000']],
    columns: ['Produk', 'Klien', 'Paket', 'Berikutnya', 'Status'],
    rows: [
      ['Website Toko Contoh', 'Toko Contoh', 'Rp 150.000 per bulan', '5 Jan 2027', 'Terjadwal'],
      ['Absensi kelas', 'Sekolah Contoh', 'Rp 150.000 per bulan', '28 Des 2026', 'Segera'],
    ],
  },
  deployments: {
    title: 'Deployments',
    purpose: 'Riwayat penayangan situs dan aplikasi.',
    action: 'Catat penayangan',
    figures: [['Bulan ini', '6'], ['Berhasil', '6'], ['Terakhir', 'Hari ini']],
    columns: ['Waktu', 'Produk', 'Versi', 'Lingkungan', 'Hasil'],
    rows: [
      ['23 Des, 18.40', 'Website Toko Contoh', '1.4', 'Tayang', 'Berhasil'],
      ['21 Des, 20.15', 'Aplikasi kasir', '2.0', 'Tayang', 'Berhasil'],
      ['21 Des, 19.50', 'Aplikasi kasir', '2.0', 'Uji coba', 'Berhasil'],
    ],
  },
  incidents: {
    title: 'Incidents',
    purpose: 'Gangguan pada produk yang sudah dipakai klien.',
    action: 'Catat gangguan',
    figures: [['Belum selesai', '1'], ['Rata-rata beres', '3 jam']],
    columns: ['Gangguan', 'Produk', 'Tingkat', 'Mulai', 'Status'],
    rows: [
      ['Foto barang tidak muncul', 'Website Toko Contoh', 'Sedang', 'Hari ini, 09.20', 'Ditangani'],
      ['Kasir lambat saat ramai', 'Aplikasi kasir', 'Tinggi', '12 Des', 'Selesai'],
    ],
  },
  handovers: {
    title: 'Handovers',
    purpose: 'Daftar serah terima sebelum proyek ditutup.',
    action: 'Mulai serah terima',
    figures: [['Berjalan', '1'], ['Tertahan pelunasan', '1']],
    columns: ['Proyek', 'Klien', 'Daftar periksa', 'Pelunasan', 'Status'],
    rows: [
      ['Website Toko Contoh', 'Toko Contoh', '4 dari 6', 'Belum', 'Tertahan'],
      ['Aplikasi kasir', 'Warung Contoh', '6 dari 6', 'Lunas', 'Selesai'],
    ],
  },
  documents: {
    title: 'Documents',
    purpose: 'Berkas penting per klien dan proyek.',
    action: 'Unggah berkas',
    figures: [['Jumlah berkas', '14'], ['Ditambah bulan ini', '3']],
    columns: ['Nama', 'Klien', 'Jenis', 'Diunggah'],
    rows: [
      ['Panduan pemakaian.pdf', 'Toko Contoh', 'Panduan', '20 Des 2026'],
      ['Kontrak kerja.pdf', 'Sekolah Contoh', 'Kontrak', '2 Jan 2026'],
      ['Logo dan foto.zip', 'Toko Contoh', 'Bahan', '12 Des 2026'],
    ],
  },
  reports: {
    title: 'Reports',
    purpose: 'Laporan bulanan yang siap diunduh.',
    action: 'Buat laporan',
    figures: [['Laporan terakhir', 'November 2026'], ['Jadwal berikutnya', '1 Jan 2027']],
    columns: ['Laporan', 'Periode', 'Isi'],
    rows: [
      ['Laporan bulanan', 'November 2026', 'Pendapatan, invoice, proyek'],
      ['Laporan bulanan', 'Oktober 2026', 'Pendapatan, invoice, proyek'],
    ],
  },
  activity: {
    title: 'Activity',
    purpose: 'Siapa mengubah apa, dan kapan.',
    figures: [['Hari ini', '12'], ['Minggu ini', '47']],
    columns: ['Waktu', 'Kegiatan', 'Bagian'],
    rows: [
      ['18.40', 'Invoice INV-0006 diterbitkan', 'Invoices'],
      ['17.55', 'Status proyek menjadi Menunggu klien', 'Projects'],
      ['16.10', 'Penawaran QT-0004 dibuat', 'Quotations'],
    ],
  },
} satisfies Record<string, PreviewConfig>;

export type PreviewId = keyof typeof PREVIEWS;
