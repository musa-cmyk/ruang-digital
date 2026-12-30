/**
 * @file packages/business/src/order-form.ts
 * @description Checks shared by the complete order form and its server endpoint.
 */

import { BRIEF_SERVICES, questionsFor } from './brief-questions';
import { TERMS_VERSION } from './pricing';

export const FILES_BY = ['upload', 'whatsapp', 'none'] as const;
export type FilesBy = (typeof FILES_BY)[number];
export const FILE_LIMIT = 5;
export const FILE_BYTES = 5 * 1024 * 1024;
/** The same list as the storage bucket. */
export const FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', txt: 'text/plain', csv: 'text/csv',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};

export interface OrderFormInput { service: string; answers: Record<string, string>; filesBy: FilesBy; terms: string }
export const ANSWER_LIMIT = 2000;

/** Keeps only the questions that belong to the chosen service. */
export function readOrderForm(input: unknown): { valid: true; value: OrderFormInput } | { valid: false; message: string } {
  const source = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};
  const service = typeof source.service === 'string' && Object.hasOwn(BRIEF_SERVICES, source.service) ? source.service : null;
  const filesBy = FILES_BY.find((item) => item === source.filesBy);
  if (!service || !filesBy) return { valid: false, message: 'Muat ulang halaman, lalu kirim lagi.' };
  const given = source.answers && typeof source.answers === 'object' ? (source.answers as Record<string, unknown>) : {};
  const answers: Record<string, string> = {};
  for (const key of ['story', ...questionsFor(service).filter((question) => question.ask).map((question) => question.key)]) {
    const value = Object.hasOwn(given, key) && typeof given[key] === 'string' ? (given[key] as string).trim() : '';
    if (value.length > (key === 'story' ? 2800 : ANSWER_LIMIT)) return { valid: false, message: 'Ada jawaban yang terlalu panjang. Ringkas dulu, atau kirim sebagai berkas.' };
    if (value) answers[key] = value;
  }
  if ((answers.story ?? '').length < 10) return { valid: false, message: 'Ceritakan kebutuhanmu, minimal satu kalimat.' };
  if (source.terms !== TERMS_VERSION) return { valid: false, message: 'Harga dan ketentuannya baru diperbarui. Muat ulang halaman, baca lagi, lalu kirim. Jawabanmu tetap tersimpan.' };
  return { valid: true, value: { service, answers, filesBy, terms: TERMS_VERSION } };
}

/** A safe name for storage that a person can still recognise. Empty when the type is not accepted. */
export function safeFileName(name: string): { name: string; type: string } | null {
  const dot = name.lastIndexOf('.');
  const ending = name.slice(dot + 1).toLowerCase();
  const type = dot > 0 && Object.hasOwn(FILE_TYPES, ending) ? FILE_TYPES[ending]! : null;
  if (!type) return null;
  const base = name.slice(0, dot).normalize('NFKD').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'berkas';
  return { name: `${base}.${ending}`, type };
}
/** Storage puts a short code before the name, so two files called logo.png do not replace each other. */
export const shownFileName = (path: string) => path.slice(path.lastIndexOf('/') + 1).replace(/^[0-9a-f]{8}-/, '');

/** For clients who only want to answer in WhatsApp. The owner gives the reply to Claude, who writes it down as an order. */
export const WHATSAPP_FORM = `*FORMULIR PESANAN RUANG DIGITAL*
Salin pesan ini, isi setelah titik dua, lalu kirim balik. Yang belum tahu boleh dikosongkan.

1. Nama:
2. Email (untuk tanda terima dan invoice):
3. Nama usaha atau lembaga:
4. Mau dibuatkan apa (website / aplikasi kasir / aplikasi sekolah / lainnya):
5. Ceritakan kebutuhannya:
6. Yang wajib ada:
7. Siapa saja yang memakai:
8. Kode model yang disukai, lihat di ruangdigital-id.pages.dev/model:
9. Kapan dibutuhkan:
10. Kisaran anggaran:
11. Bahan yang sudah siap (logo, foto, tulisan):
12. Sudah membaca dan setuju harga serta ketentuan di ruangdigital-id.pages.dev/harga (sudah / belum):`;
