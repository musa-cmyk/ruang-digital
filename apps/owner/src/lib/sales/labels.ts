import type { QuotationVersionRead } from '@ruang-digital/types';

const LABELS: Record<string, string> = { DRAFT: 'Draft', ISSUED: 'Terbit', SENT: 'Terkirim', NEGOTIATION: 'Negosiasi', ACCEPTED: 'Disetujui', REJECTED: 'Ditolak', EXPIRED: 'Kedaluwarsa', SUPERSEDED: 'Diganti versi baru', CANCELLED: 'Dibatalkan' };
export const quotationStatus = (status: QuotationVersionRead['status']): string => LABELS[status] ?? status;
