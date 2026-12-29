import type { Json } from '@ruang-digital/types';
import { rupiah } from '../finance/format';

export interface LogRow { id: string; action: string; entity_type: string; entity_id: string | null; before_state: Json | null; after_state: Json | null; reason: string | null; created_at: string }

const THING: Record<string, [name: string, path?: string]> = {
  invoices: ['Invoice', '/finance/invoices/'], payments: ['Pembayaran'], credit_notes: ['Nota kredit'], quotations: ['Penawaran', '/sales/quotations/'], quotation_versions: ['Penawaran'],
  clients: ['Klien', '/crm/clients/'], leads: ['Calon klien', '/crm/leads/'], inbound_requests: ['Pesan masuk', '/inbox/'], projects: ['Proyek', '/projects/'], tasks: ['Tugas'], milestones: ['Tahap'],
  portfolio_items: ['Karya'], testimonials: ['Testimoni'], work_feedback: ['Masukan karya'], store_products: ['Barang etalase'], price_list: ['Harga'], cash_entries: ['Catatan uang'], bank_accounts: ['Rekening bank'], e_wallets: ['E-wallet'], business_profiles: ['Profil usaha'],
  owner_security: ['Keamanan'], invitations: ['Undangan'], box_keys: ['BoxQu'], briefs: ['Rancangan', '/sales/briefs/'], work_records: ['Catatan pekerjaan'], services: ['Layanan'], service_packages: ['Paket layanan'], app_settings: ['Pengaturan'],
};
const KIND: Record<string, string> = { REQUEST: 'Permintaan klien', PRODUCT: 'Produk', CONTRACT: 'Kontrak', MAINTENANCE: 'Perawatan', DEPLOYMENT: 'Penayangan', INCIDENT: 'Gangguan', HANDOVER: 'Serah terima', DOCUMENT: 'Dokumen' };
const DONE: Record<string, string> = {
  CREATE: 'dibuat', INSERT: 'ditambahkan', UPDATE: 'diubah', DELETE: 'dihapus', ISSUE: 'diterbitkan', VOID: 'dibatalkan', REVERSE: 'dibatalkan catatannya', RECORD: 'dicatat', PUBLISH: 'diatur tampil di situs', MARK_PRACTICE: 'diubah tanda uji cobanya',
  CLIENT_ACCEPT: 'disetujui klien', CLIENT_SUBMIT: 'dikirim klien', VISITOR_SUBMIT: 'dikirim pengunjung', MFA_ON: 'masuk: kode tambahan dinyalakan', MFA_OFF: 'masuk: kode tambahan dimatikan', STATUS_CHANGE: 'diubah statusnya', UNPUBLISH: 'disembunyikan dari situs',
};
/** Only names and numbers; bank and e-wallet numbers never reach this page. */
const NAMES = ['invoice_number', 'quotation_number', 'credit_number', 'title', 'name', 'author_name', 'accepted_name', 'description', 'provider', 'bank_name', 'business_name'];
const read = (state: Json | null) => (state && typeof state === 'object' && !Array.isArray(state) ? (state as Record<string, unknown>) : {});

export function describeLog(row: LogRow): { text: string; name: string; href: string | null; note: string | null } {
  const after = read(row.after_state);
  const before = read(row.before_state);
  const [base, path] = THING[row.entity_type] ?? [row.entity_type.replaceAll('_', ' ')];
  const thing = KIND[String(after.kind ?? before.kind)] ?? base;
  const name = NAMES.map((key) => after[key] ?? before[key]).find((value) => typeof value === 'string' && value) as string | undefined;
  const amount = row.entity_type === 'payments' || row.entity_type === 'credit_notes' ? Number(after.amount ?? before.amount) : 0;
  const published = row.action === 'PUBLISH' && typeof after.is_published === 'boolean' ? (after.is_published ? 'ditampilkan di situs' : 'disembunyikan dari situs') : null;
  return { text: `${thing} ${published ?? DONE[row.action] ?? row.action.toLowerCase().replaceAll('_', ' ')}`, name: [name, amount > 0 && rupiah(amount)].filter(Boolean).join(', '), href: path && row.entity_id && row.action !== 'DELETE' ? path + row.entity_id : null, note: row.reason };
}
