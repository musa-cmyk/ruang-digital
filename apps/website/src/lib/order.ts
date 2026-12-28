import { CLIENT_STATUS, WEBSITE_SERVICES } from '@ruang-digital/business';
import { callDatabase } from './database';

export interface PublicOrder {
  step: 'SENT' | 'TALK' | 'QUOTE' | 'WORK' | 'DONE' | 'CLOSED';
  sent_at: string | null;
  service: string | null;
  quotation: { number: string; state: 'OPEN' | 'ACCEPTED' | 'SUPERSEDED' | 'EXPIRED' | 'CLOSED'; token: string } | null;
  invoices: Array<{ number: string; paid: boolean; due_date: string | null; token: string }>;
  project: { name: string; status: string; status_at: string; note: string | null; note_at: string | null; start_date: string | null; deadline: string | null; progress: number; stages: Array<{ name: string; progress: number }> } | null;
}

export const getOrder = (token: string) => callDatabase<PublicOrder | null>('get_public_order', { p_token: token });
/** The link for the form that was just sent. The order is safe either way, so a failure here only leaves the link out. */
export const getTracking = (submissionId: string) => callDatabase<string | null>('get_request_tracking', { p_submission_id: submissionId }).catch(() => null);

/** The same link for someone who goes on to the complete form. */
export const markSure = (submissionId: string) => callDatabase<string | null>('mark_sure_request', { p_submission_id: submissionId }).catch(() => getTracking(submissionId));

export function orderNow(order: PublicOrder): { label: string; text: string } {
  if (order.project) return CLIENT_STATUS[order.project.status] ?? CLIENT_STATUS.IN_PROGRESS!;
  if (order.step === 'CLOSED') return { label: 'Tidak dilanjutkan', text: 'Permintaan ini sudah ditutup. Hubungi kami kalau kamu masih membutuhkannya.' };
  if (order.step === 'QUOTE') return order.quotation?.state === 'ACCEPTED' ? { label: 'Penawaran disetujui', text: 'Kami sedang menyiapkan jadwal pengerjaannya.' }
    : order.quotation?.state === 'OPEN' ? { label: 'Menunggu persetujuanmu', text: 'Penawarannya sudah jadi. Baca isinya, lalu setujui kalau sudah cocok.' }
    : { label: 'Penawaran perlu diperbarui', text: 'Penawaran terakhir sudah tidak berlaku. Hubungi kami untuk versi terbarunya.' };
  if (order.step === 'TALK') return { label: 'Sedang dibahas', text: 'Kami sudah membaca kebutuhanmu dan sedang menyusun isinya.' };
  return { label: 'Menunggu dibaca', text: 'Kebutuhanmu sudah masuk. Kami akan membalas lewat WhatsApp.' };
}
export const orderTitle = (order: PublicOrder) => order.project?.name ?? WEBSITE_SERVICES.find((item) => item.id === order.service && item.id !== 'lainnya')?.label ?? 'Pesananmu';
