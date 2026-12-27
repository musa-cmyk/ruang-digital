import type { RecordKind, WorkRecordRead } from '@ruang-digital/types';

type Tone = 'calm' | 'busy' | 'wait' | 'good' | 'bad';
export interface StatusOption { label: string; tone: Tone; /** Moves to the closed part of the list. */ closed?: boolean }
export interface KindConfig {
  title: string; description: string; add: string; path: string; empty: string;
  name: string; nameHint: string; note: string;
  status: Record<string, StatusOption>;
  category?: { label: string; options: Record<string, string> };
  /** Which pickers and fields the form shows, with their labels. */
  client?: boolean; project?: boolean; product?: boolean;
  amount?: string; start?: string; end?: string; link?: string;
  required?: Array<'start' | 'end' | 'link' | 'project'>;
  /** Today is filled in for a new row. */
  startsToday?: boolean;
  checklist?: string[];
  /** One tap in the list instead of opening the form. */
  finish?: { label: string; status: string; saved: string };
  closedTitle?: string;
}

export const RECORD_KINDS: Record<RecordKind, KindConfig> = {
  REQUEST: {
    title: 'Permintaan klien', description: 'Revisi, perbaikan, dan tambahan yang diminta klien setelah proyek berjalan.', add: 'Catat permintaan', path: '/projects/requests',
    empty: 'Belum ada permintaan. Catat yang datang lewat WhatsApp supaya tidak tercecer dan jatah revisinya terhitung.',
    name: 'Yang diminta', nameHint: 'Contoh: ganti warna tombol pesan', note: 'Rincian (boleh kosong)',
    status: { OPEN: { label: 'Baru', tone: 'busy' }, DOING: { label: 'Dikerjakan', tone: 'busy' }, WAITING: { label: 'Menunggu klien', tone: 'wait' }, DONE: { label: 'Selesai', tone: 'good', closed: true }, REJECTED: { label: 'Tidak dikerjakan', tone: 'calm', closed: true } },
    category: { label: 'Jenis', options: { REVISION: 'Revisi', BUG: 'Perbaikan kesalahan', CHANGE: 'Tambahan baru' } },
    project: true, end: 'Janji selesai (boleh kosong)', required: ['project'], finish: { label: 'Selesai', status: 'DONE', saved: 'Permintaan selesai.' }, closedTitle: 'Sudah selesai',
  },
  PRODUCT: {
    title: 'Produk', description: 'Situs dan aplikasi yang sudah jadi dan masih kamu jaga.', add: 'Tambah produk', path: '/operations/products',
    empty: 'Belum ada produk. Tambahkan situs atau aplikasi yang sudah jadi, lengkap dengan tanggal domainnya berakhir supaya kamu diingatkan.',
    name: 'Nama situs atau aplikasi', nameHint: 'Contoh: Toko Bu Rina', note: 'Catatan (boleh kosong)',
    status: { ACTIVE: { label: 'Dipakai', tone: 'good' }, STOPPED: { label: 'Tidak dipakai lagi', tone: 'calm', closed: true } },
    category: { label: 'Milik', options: { CLIENT: 'Klien', OWN: 'Ruang Digital' } },
    client: true, project: true, link: 'Alamat (boleh kosong)', start: 'Mulai dipakai (boleh kosong)', end: 'Domain berakhir (boleh kosong)', closedTitle: 'Tidak dipakai lagi',
  },
  CONTRACT: {
    title: 'Kontrak', description: 'Kesepakatan tertulis dengan klien dan kapan berakhirnya.', add: 'Catat kontrak', path: '/operations/contracts',
    empty: 'Belum ada kontrak. Catat kesepakatan yang punya masa berlaku, misalnya perawatan setahun.',
    name: 'Nama kontrak', nameHint: 'Contoh: Perawatan situs 2027', note: 'Isi pokoknya (boleh kosong)',
    status: { DRAFT: { label: 'Belum ditandatangani', tone: 'wait' }, ACTIVE: { label: 'Berlaku', tone: 'good' }, ENDED: { label: 'Berakhir', tone: 'calm', closed: true } },
    client: true, project: true, amount: 'Nilai (Rp, boleh kosong)', start: 'Mulai', end: 'Berakhir (boleh kosong)', link: 'Tautan berkas, misalnya Google Drive (boleh kosong)', required: ['start'], startsToday: true, finish: { label: 'Akhiri', status: 'ENDED', saved: 'Kontrak ditandai berakhir.' }, closedTitle: 'Sudah berakhir',
  },
  MAINTENANCE: {
    title: 'Perawatan', description: 'Pekerjaan rutin untuk situs dan aplikasi yang sudah tayang.', add: 'Jadwalkan perawatan', path: '/operations/maintenance',
    empty: 'Belum ada jadwal. Buat misalnya "cek cadangan data" tiap bulan. Setelah ditandai selesai, jadwal berikutnya terisi sendiri.',
    name: 'Yang dikerjakan', nameHint: 'Contoh: cek cadangan data', note: 'Catatan (boleh kosong)',
    status: { ACTIVE: { label: 'Berjalan', tone: 'busy' }, STOPPED: { label: 'Berhenti', tone: 'calm', closed: true } },
    category: { label: 'Seberapa sering', options: { MONTHLY: 'Tiap bulan', QUARTERLY: 'Tiap 3 bulan', HALF_YEARLY: 'Tiap 6 bulan', YEARLY: 'Tiap tahun', ONCE: 'Sekali saja' } },
    product: true, client: true, end: 'Jadwal berikutnya', required: ['end'], finish: { label: 'Selesai dikerjakan', status: 'ACTIVE', saved: 'Perawatan selesai dicatat.' }, closedTitle: 'Sudah berhenti',
  },
  DEPLOYMENT: {
    title: 'Penayangan', description: 'Catatan kapan versi baru sebuah situs atau aplikasi ditayangkan.', add: 'Catat penayangan', path: '/operations/deployments',
    empty: 'Belum ada catatan. Tulis apa yang berubah setiap kali menayangkan versi baru, supaya mudah dicari kalau ada masalah.',
    name: 'Yang ditayangkan', nameHint: 'Contoh: halaman promo Lebaran', note: 'Apa yang berubah (boleh kosong)',
    status: { OK: { label: 'Berhasil', tone: 'good' }, FAILED: { label: 'Gagal', tone: 'bad' } },
    product: true, project: true, start: 'Tanggal tayang', link: 'Alamat (boleh kosong)', required: ['start'], startsToday: true,
  },
  INCIDENT: {
    title: 'Gangguan', description: 'Masalah pada situs atau aplikasi yang sedang dipakai.', add: 'Catat gangguan', path: '/operations/incidents',
    empty: 'Tidak ada gangguan tercatat. Semoga tetap begitu.',
    name: 'Apa yang terjadi', nameHint: 'Contoh: halaman kasir tidak bisa dibuka', note: 'Penyebab dan cara membereskannya (boleh kosong)',
    status: { OPEN: { label: 'Belum beres', tone: 'bad' }, DONE: { label: 'Beres', tone: 'good', closed: true } },
    category: { label: 'Jenis', options: { DOWN: 'Tidak bisa dibuka', ERROR: 'Ada yang salah', SLOW: 'Lambat', DATA: 'Data bermasalah', OTHER: 'Lainnya' } },
    product: true, client: true, start: 'Mulai', end: 'Beres pada (boleh kosong)', required: ['start'], startsToday: true, finish: { label: 'Sudah beres', status: 'DONE', saved: 'Gangguan ditandai beres.' }, closedTitle: 'Sudah beres',
  },
  HANDOVER: {
    title: 'Serah terima', description: 'Yang harus lengkap sebelum pekerjaan resmi menjadi milik klien.', add: 'Mulai serah terima', path: '/operations/handovers',
    empty: 'Belum ada serah terima. Mulai saat proyek hampir selesai, daftar periksanya sudah disiapkan.',
    name: 'Yang diserahkan', nameHint: 'Contoh: Situs Toko Bu Rina', note: 'Catatan (boleh kosong)',
    status: { OPEN: { label: 'Belum lengkap', tone: 'wait' }, DONE: { label: 'Selesai', tone: 'good', closed: true } },
    project: true, start: 'Tanggal serah terima (boleh kosong)', end: 'Garansi sampai (boleh kosong)', link: 'Tautan berita acara (boleh kosong)', required: ['project'],
    checklist: ['Semua permintaan dan perbaikan selesai', 'Pembayaran lunas', 'Akun dan domain sudah atas nama klien', 'Kata sandi diganti sendiri oleh klien', 'Cadangan data diserahkan', 'Cara pakai sudah dijelaskan', 'Klien sudah mencoba sendiri'],
    finish: { label: 'Tandai selesai', status: 'DONE', saved: 'Serah terima selesai.' }, closedTitle: 'Sudah selesai',
  },
  DOCUMENT: {
    title: 'Dokumen', description: 'Tautan ke berkas penting, misalnya di Google Drive. Berkasnya tetap di tempat asalnya.', add: 'Tambah dokumen', path: '/operations/documents',
    empty: 'Belum ada dokumen. Simpan tautan perjanjian, bukti bayar, dan bahan dari klien supaya mudah dicari.',
    name: 'Nama dokumen', nameHint: 'Contoh: Logo dan foto Toko Bu Rina', note: 'Catatan (boleh kosong)',
    status: { ACTIVE: { label: 'Tersimpan', tone: 'calm' } },
    category: { label: 'Jenis', options: { MATERIAL: 'Bahan dari klien', AGREEMENT: 'Perjanjian', RECEIPT: 'Bukti bayar', GUIDE: 'Panduan', OTHER: 'Lainnya' } },
    client: true, project: true, link: 'Tautan', required: ['link'],
  },
};

export const TONE: Record<Tone, string> = {
  calm: 'border-border bg-muted text-muted-foreground', busy: 'border-info/40 bg-info/10 text-info', wait: 'border-warning/40 bg-warning/10 text-warning',
  good: 'border-success/40 bg-success/10 text-success', bad: 'border-danger/40 bg-danger/10 text-danger',
};

/** Revisions that come with a project before they become extra work (MASTER_PRD §21). */
export const INCLUDED_REVISIONS = 3;
export const revisionsUsed = (records: WorkRecordRead[], projectId: string) => records.filter((row) => row.kind === 'REQUEST' && row.category === 'REVISION' && row.project_id === projectId && row.status !== 'REJECTED').length;

const MONTHS: Record<string, number> = { MONTHLY: 1, QUARTERLY: 3, HALF_YEARLY: 6, YEARLY: 12 };
/** The next date after `today`, counted from the planned date so the rhythm stays. The 31st becomes the last day of a shorter month. */
export function nextSchedule(planned: string, category: string | null, today: string): string | null {
  const step = MONTHS[category ?? ''];
  if (!step) return null;
  const [year, month, day] = planned.split('-').map(Number) as [number, number, number];
  for (let turn = 1; turn < 600; turn += 1) {
    const last = new Date(Date.UTC(year, month - 1 + turn * step + 1, 0));
    const next = `${last.toISOString().slice(0, 8)}${String(Math.min(day, last.getUTCDate())).padStart(2, '0')}`;
    if (next > today) return next;
  }
  return null;
}

/** What one tap on the finish button saves. */
export function finished(record: WorkRecordRead, today: string): Pick<WorkRecordRead, 'status' | 'start_date' | 'end_date'> {
  if (record.kind === 'MAINTENANCE') {
    const next = record.end_date ? nextSchedule(record.end_date, record.category, today) : null;
    return { status: next ? 'ACTIVE' : 'STOPPED', start_date: today, end_date: next };
  }
  const start = record.start_date ?? (record.kind === 'HANDOVER' ? today : null);
  if (record.kind === 'INCIDENT') return { status: 'DONE', start_date: start, end_date: start && start > today ? start : today };
  return { status: RECORD_KINDS[record.kind].finish?.status ?? record.status, start_date: start, end_date: record.end_date };
}
