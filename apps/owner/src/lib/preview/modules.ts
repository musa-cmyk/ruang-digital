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
  finance: {
    title: 'Overview',
    purpose: 'Gambaran keuangan dalam satu halaman.',
    figures: [['Uang masuk bulan ini', 'Rp 4.500.000'], ['Pengeluaran', 'Rp 850.000'], ['Sisa bersih', 'Rp 3.650.000']],
    chart: [{ name: 'Uang masuk', values: [1500000, 2000000, 3500000, 2500000, 3000000, 4500000] }, { name: 'Pengeluaran', values: [400000, 500000, 900000, 600000, 600000, 850000] }],
    columns: ['Keterangan', 'Bulan ini', 'Bulan lalu'],
    rows: [
      ['Uang masuk', 'Rp 4.500.000', 'Rp 3.000.000'],
      ['Pengeluaran', 'Rp 850.000', 'Rp 600.000'],
      ['Belum dibayar klien', 'Rp 1.900.000', 'Rp 2.250.000'],
    ],
  },
  revenue: {
    title: 'Revenue',
    purpose: 'Pendapatan per bulan dan per klien.',
    figures: [['Tahun ini', 'Rp 21.500.000'], ['Rata-rata per bulan', 'Rp 3.580.000'], ['Klien membayar', '6']],
    chart: [{ name: 'Pendapatan', values: [1500000, 2000000, 3500000, 2500000, 3000000, 4500000] }],
    columns: ['Klien', 'Jumlah invoice', 'Pendapatan'],
    rows: [
      ['Sekolah Contoh', '4', 'Rp 9.000.000'],
      ['Toko Contoh', '3', 'Rp 7.500.000'],
      ['Warung Contoh', '2', 'Rp 5.000.000'],
    ],
  },
  expenses: {
    title: 'Expenses',
    purpose: 'Catatan pengeluaran usaha dan proyek.',
    action: 'Catat pengeluaran',
    figures: [['Bulan ini', 'Rp 850.000'], ['Rutin per bulan', 'Rp 350.000'], ['Belum ada nota', '1']],
    columns: ['Tanggal', 'Keterangan', 'Kategori', 'Proyek', 'Jumlah'],
    rows: [
      ['20 Des', 'Perpanjang domain', 'Domain', 'Website Toko Contoh', 'Rp 250.000'],
      ['15 Des', 'Hosting bulanan', 'Hosting', 'Umum', 'Rp 350.000'],
      ['8 Des', 'Beli ikon dan foto', 'Aset', 'Website Toko Contoh', 'Rp 250.000'],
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
  'cash-flow': {
    title: 'Cash Flow',
    purpose: 'Uang masuk dibanding uang keluar tiap bulan.',
    figures: [['Masuk', 'Rp 4.500.000'], ['Keluar', 'Rp 850.000'], ['Selisih', 'Rp 3.650.000']],
    chart: [{ name: 'Masuk', values: [1500000, 2000000, 3500000, 2500000, 3000000, 4500000] }, { name: 'Keluar', values: [400000, 500000, 900000, 600000, 600000, 850000] }],
    columns: ['Tanggal', 'Keterangan', 'Masuk', 'Keluar'],
    rows: [
      ['22 Des', 'Pembayaran INV-0006', 'Rp 2.000.000', '-'],
      ['20 Des', 'Perpanjang domain', '-', 'Rp 250.000'],
      ['18 Des', 'Pembayaran INV-0005', 'Rp 2.500.000', '-'],
    ],
  },
  profitability: {
    title: 'Profitability',
    purpose: 'Keuntungan tiap proyek setelah dikurangi biaya.',
    figures: [['Rata-rata untung', '78%'], ['Paling untung', 'Kasir Contoh'], ['Perlu dicek', '1 proyek']],
    columns: ['Proyek', 'Pendapatan', 'Biaya', 'Untung'],
    rows: [
      ['Kasir Contoh', 'Rp 5.000.000', 'Rp 600.000', 'Rp 4.400.000 (88%)'],
      ['Website Toko Contoh', 'Rp 3.500.000', 'Rp 750.000', 'Rp 2.750.000 (79%)'],
      ['Landing Page Contoh', 'Rp 1.000.000', 'Rp 700.000', 'Rp 300.000 (30%)'],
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
