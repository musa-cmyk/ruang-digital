/**
 * @file packages/business/src/website-inquiry.ts
 * @description Validation shared by the public inquiry form and its server endpoint (MASTER_PRD §13, §47)
 */

export const WEBSITE_SERVICES = [
  { id: 'website', label: 'Pembuatan website' },
  { id: 'kasir', label: 'Aplikasi kasir & web toko' },
  { id: 'sekolah', label: 'Aplikasi sekolah & Apps Script' },
  { id: 'template', label: 'Template & produk digital' },
  { id: 'lainnya', label: 'Belum tahu, mau tanya dulu' },
] as const;

export type WebsiteServiceId = (typeof WEBSITE_SERVICES)[number]['id'];

export interface WebsiteInquiry {
  submissionId: string;
  name: string;
  phone: string;
  email: string;
  company: string;
  budget: string;
  service: WebsiteServiceId;
  message: string;
}

export type WebsiteInquiryField = keyof WebsiteInquiry;
export type WebsiteInquiryErrors = Partial<Record<WebsiteInquiryField, string>>;
export type WebsiteInquiryResult = { valid: true; value: WebsiteInquiry } | { valid: false; errors: WebsiteInquiryErrors };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizePhone(value: string): string | null {
  const compact = value.replace(/[\s().-]/g, '');
  const international = compact.startsWith('0') ? `+62${compact.slice(1)}` : compact.startsWith('62') ? `+${compact}` : compact;
  return /^\+[1-9]\d{8,14}$/.test(international) ? international : null;
}

export function serviceLabel(id: WebsiteServiceId): string {
  return WEBSITE_SERVICES.find(service => service.id === id)!.label;
}

export function validateWebsiteInquiry(input: unknown): WebsiteInquiryResult {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? (input as Record<string, unknown>) : {};
  const text = (key: string) => (typeof source[key] === 'string' ? (source[key] as string).trim() : '');
  const errors: WebsiteInquiryErrors = {};
  const name = text('name');
  const phone = normalizePhone(text('phone'));
  const email = text('email');
  const company = text('company');
  const budget = text('budget');
  const message = text('message');
  const service = WEBSITE_SERVICES.find(item => item.id === source.service)?.id;
  if (!UUID.test(text('submissionId'))) errors.submissionId = 'Muat ulang halaman, lalu kirim lagi.';
  if (name.length < 2 || name.length > 100) errors.name = 'Tulis namamu, 2 sampai 100 huruf.';
  if (!phone) errors.phone = 'Tulis nomor WhatsApp yang aktif, misalnya 0812 3456 7890.';
  // Whoever is sure gets the papers of the project by email.
  if (source.sure === true && !email) errors.email = 'Tulis emailmu. Tanda terima dan invoice dikirim ke sana.';
  else if (email && (email.length > 200 || !EMAIL.test(email))) errors.email = 'Periksa lagi alamat emailnya.';
  if (company.length > 150) errors.company = 'Nama usaha atau lembaga maksimal 150 huruf.';
  if (budget.length > 60) errors.budget = 'Tulis perkiraan anggaran dengan lebih singkat.';
  if (!service) errors.service = 'Pilih salah satu kebutuhan.';
  if (message.length < 10) errors.message = 'Ceritakan kebutuhanmu, minimal satu kalimat.';
  else if (message.length > 2800) errors.message = 'Ceritanya terlalu panjang. Ringkas sampai 2.800 huruf.';
  if (Object.keys(errors).length || !phone || !service) return { valid: false, errors };
  return { valid: true, value: { submissionId: text('submissionId'), name, phone, email, company, budget, service, message } };
}
