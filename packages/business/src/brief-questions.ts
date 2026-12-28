/**
 * @file packages/business/src/brief-questions.ts
 * @description What must be known before something can be designed. The client's form and the owner's design sheet ask the same things.
 */

export interface Question {
  key: string;
  /** How the owner sees it. */
  label: string;
  /** How it is asked to the client; empty means the owner answers it. */
  ask: string;
  hint: string;
  /** Heading in the outline. */
  part: string;
}

export const BRIEF_SERVICES: Record<string, string> = { website: 'Website', kasir: 'Aplikasi kasir dan toko', sekolah: 'Aplikasi sekolah', template: 'Template dan produk digital', lainnya: 'Belum pasti' };

const COMMON: Question[] = [
  { key: 'model', label: 'Model acuan', ask: 'Ada model contoh di situs kami yang mendekati? Lihat di ruangdigital-id.pages.dev/model, lalu sebutkan kodenya.', hint: 'Contoh: W-1, tapi warnanya biru', part: 'Model acuan' },
  { key: 'goal', label: 'Tujuannya', ask: 'Apa yang paling ingin dicapai? Masalah apa yang mau diselesaikan?', hint: 'Contoh: pelanggan bisa pesan tanpa menunggu balasan WhatsApp', part: 'Tujuan' },
  { key: 'users', label: 'Siapa yang memakai', ask: 'Siapa saja yang akan memakainya, dan kira-kira berapa orang?', hint: 'Contoh: pemilik, 2 kasir, dan pembeli', part: 'Pemakai' },
  { key: 'must', label: 'Yang wajib ada', ask: 'Apa saja yang wajib bisa dilakukan sejak awal?', hint: 'Satu baris satu hal', part: 'Fitur wajib' },
];
const EXTRA: Record<string, Question[]> = {
  website: [
    { key: 'pages', label: 'Halaman yang dibutuhkan', ask: 'Halaman apa saja yang dibutuhkan? Misalnya beranda, tentang, produk, kontak.', hint: 'Satu baris satu halaman', part: 'Halaman' },
    { key: 'domain', label: 'Alamat situs (domain)', ask: 'Sudah punya alamat situs sendiri? Kalau belum, ingin namanya apa?', hint: 'Contoh: belum punya, ingin tokorina.com', part: 'Alamat situs' },
  ],
  kasir: [
    { key: 'items', label: 'Barang dan cabang', ask: 'Kira-kira ada berapa jenis barang, dan ada berapa toko atau cabang?', hint: 'Contoh: 300 barang, 1 toko', part: 'Barang dan cabang' },
    { key: 'devices', label: 'Perangkat dan internet', ask: 'Nanti dipakai di HP, tablet, atau laptop? Perlu cetak struk? Internetnya lancar?', hint: 'Contoh: 1 tablet, printer bluetooth, internet kadang mati', part: 'Perangkat' },
  ],
  sekolah: [
    { key: 'roles', label: 'Kelas dan peran', ask: 'Untuk berapa kelas, dan siapa saja yang boleh melihat atau mengisi datanya?', hint: 'Contoh: 12 kelas, guru mengisi, kepala sekolah melihat', part: 'Kelas dan peran' },
    { key: 'current', label: 'Cara yang dipakai sekarang', ask: 'Sekarang dikerjakan dengan apa? Kalau ada, boleh kirim contoh berkasnya.', hint: 'Contoh: Excel per kelas, direkap manual', part: 'Cara sekarang' },
  ],
  template: [
    { key: 'format', label: 'Bentuk hasilnya', ask: 'Ingin dalam bentuk apa? Misalnya Excel, PDF, Canva, atau web.', hint: 'Contoh: Excel yang bisa diisi di HP', part: 'Bentuk hasil' },
  ],
  lainnya: [],
};
const LAST: Question[] = [
  { key: 'later', label: 'Boleh menyusul', ask: 'Ada yang bagus kalau ada, tapi boleh menyusul nanti?', hint: 'Satu baris satu hal', part: 'Menyusul' },
  { key: 'examples', label: 'Contoh yang disukai', ask: 'Ada contoh situs atau aplikasi yang disukai? Boleh kirim tautannya, dan bagian mana yang disukai.', hint: 'Tautan, dan apa yang disukai', part: 'Contoh yang disukai' },
  { key: 'materials', label: 'Bahan yang sudah ada', ask: 'Bahan apa yang sudah siap? Misalnya logo, foto, tulisan, daftar harga.', hint: 'Contoh: logo ada, foto produk belum', part: 'Bahan' },
  { key: 'deadline', label: 'Kapan dibutuhkan', ask: 'Kapan ingin mulai dipakai? Ada acara atau tanggal tertentu?', hint: 'Contoh: sebelum Ramadan', part: 'Waktu' },
  { key: 'budget', label: 'Perkiraan anggaran', ask: 'Kira-kira berapa anggaran yang disiapkan? Kisaran saja tidak apa-apa.', hint: 'Kisaran saja cukup', part: 'Anggaran' },
];
const OWN: Question = { key: 'doubts', label: 'Yang masih kamu ragukan', ask: '', hint: 'Yang mau ditanyakan ke Claude, atau yang belum jelas dari klien', part: 'Yang belum jelas' };

export const questionsFor = (service: string): Question[] => [...COMMON, ...(EXTRA[service] ?? []), ...LAST, OWN];
