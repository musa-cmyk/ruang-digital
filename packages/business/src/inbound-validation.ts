/**
 * @file packages/business/src/inbound-validation.ts
 * @description Boundary validation logic for Ruang Digital Inbound Requests (Inbox domain)
 * Requirements: MASTER_PRD.md §13 (Intake & Inbound Requests)
 *               Database_Schema.md §1.5
 */

export type InboundRequestSource =
  | 'WEBSITE'
  | 'RFQ'
  | 'WHATSAPP'
  | 'INSTAGRAM'
  | 'REFERRAL'
  | 'PHONE'
  | 'MEETING'
  | 'MANUAL';

export type InboundRequestStatus =
  | 'NEW'
  | 'REVIEWED'
  | 'CONVERTED'
  | 'REJECTED'
  | 'ARCHIVED';

export const CANONICAL_INBOUND_SOURCES: readonly InboundRequestSource[] = [
  'WEBSITE',
  'RFQ',
  'WHATSAPP',
  'INSTAGRAM',
  'REFERRAL',
  'PHONE',
  'MEETING',
  'MANUAL',
] as const;

export const CANONICAL_INBOUND_STATUSES: readonly InboundRequestStatus[] = [
  'NEW',
  'REVIEWED',
  'CONVERTED',
  'REJECTED',
  'ARCHIVED',
] as const;

export type InboundValidationResult =
  | { valid: true }
  | { valid: false; field: string; message: string };

export type ValidationResult = InboundValidationResult;

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): boolean {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

export function isJsonCompatible(value: unknown): boolean {
  try {
    JSON.stringify(value);
    return true;
  } catch {
    return false;
  }
}

export const ALLOWED_CREATE_INBOUND_FIELDS: ReadonlySet<string> = new Set([
  'source',
  'sender_name',
  'sender_email',
  'sender_phone',
  'company_name',
  'service_id',
  'service_package_id',
  'budget_range',
  'message',
  'raw_payload',
]);

export const ALLOWED_UPDATE_INBOUND_FIELDS: ReadonlySet<string> = new Set([
  'sender_name',
  'sender_email',
  'sender_phone',
  'company_name',
  'service_id',
  'service_package_id',
  'budget_range',
  'message',
  'raw_payload',
]);

export function isCanonicalInboundSource(value: unknown): value is InboundRequestSource {
  return typeof value === 'string' && (CANONICAL_INBOUND_SOURCES as readonly string[]).includes(value);
}

export function isCanonicalInboundStatus(value: unknown): value is InboundRequestStatus {
  return typeof value === 'string' && (CANONICAL_INBOUND_STATUSES as readonly string[]).includes(value);
}

export function validateCreateInboundRequestInput(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, field: 'inbound_request', message: 'Payload inbound request tidak valid.' };
  }

  for (const key of Object.keys(input)) {
    if (!ALLOWED_CREATE_INBOUND_FIELDS.has(key)) {
      return {
        valid: false,
        field: 'inbound_request',
        message: `Field '${key}' tidak dikenal atau tidak diizinkan pada pembuatan inbound request.`,
      };
    }
  }

  const p = input as Record<string, unknown>;

  // Source: required, canonical
  if (!isCanonicalInboundSource(p.source)) {
    return { valid: false, field: 'source', message: 'Sumber (source) inbound request tidak valid.' };
  }

  // Sender name: required, non-empty
  if (typeof p.sender_name !== 'string' || !p.sender_name.trim()) {
    return { valid: false, field: 'sender_name', message: 'Nama pengirim wajib diisi dan tidak boleh kosong.' };
  }

  // Message: required, non-empty
  if (typeof p.message !== 'string' || !p.message.trim()) {
    return { valid: false, field: 'message', message: 'Pesan wajib diisi dan tidak boleh kosong.' };
  }

  // Optional sender_email
  if (p.sender_email !== undefined && p.sender_email !== null) {
    if (typeof p.sender_email !== 'string' || !p.sender_email.trim()) {
      return { valid: false, field: 'sender_email', message: 'Email pengirim tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional sender_phone
  if (p.sender_phone !== undefined && p.sender_phone !== null) {
    if (typeof p.sender_phone !== 'string' || !p.sender_phone.trim()) {
      return { valid: false, field: 'sender_phone', message: 'Nomor telepon pengirim tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional company_name: must be string if supplied
  if (p.company_name !== undefined && p.company_name !== null) {
    if (typeof p.company_name !== 'string') {
      return { valid: false, field: 'company_name', message: 'Nama perusahaan harus berupa string.' };
    }
  }

  // Optional budget_range: must be string if supplied
  if (p.budget_range !== undefined && p.budget_range !== null) {
    if (typeof p.budget_range !== 'string') {
      return { valid: false, field: 'budget_range', message: 'Rentang anggaran (budget_range) harus berupa string.' };
    }
  }

  // Optional service_id: must be valid UUID if supplied
  if (p.service_id !== undefined && p.service_id !== null) {
    if (!isValidUuid(p.service_id)) {
      return { valid: false, field: 'service_id', message: 'Format service_id harus berupa UUID valid.' };
    }
  }

  // Optional service_package_id: must be valid UUID if supplied
  if (p.service_package_id !== undefined && p.service_package_id !== null) {
    if (!isValidUuid(p.service_package_id)) {
      return { valid: false, field: 'service_package_id', message: 'Format service_package_id harus berupa UUID valid.' };
    }
  }

  // Optional raw_payload: must be JSON-compatible value if supplied
  if (p.raw_payload !== undefined && p.raw_payload !== null) {
    if (!isJsonCompatible(p.raw_payload)) {
      return { valid: false, field: 'raw_payload', message: 'Nilai raw_payload harus kompatibel dengan format JSON.' };
    }
  }

  return { valid: true };
}

export function validateUpdateInboundRequestInput(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, field: 'inbound_request', message: 'Payload pembaruan inbound request tidak valid.' };
  }

  for (const key of Object.keys(input)) {
    if (!ALLOWED_UPDATE_INBOUND_FIELDS.has(key)) {
      return {
        valid: false,
        field: 'inbound_request',
        message: `Field '${key}' tidak dikenal atau tidak diizinkan pada pembaruan inbound request.`,
      };
    }
  }

  const p = input as Record<string, unknown>;

  // Sender name if supplied
  if (p.sender_name !== undefined) {
    if (typeof p.sender_name !== 'string' || !p.sender_name.trim()) {
      return { valid: false, field: 'sender_name', message: 'Nama pengirim tidak boleh kosong.' };
    }
  }

  // Message if supplied
  if (p.message !== undefined) {
    if (typeof p.message !== 'string' || !p.message.trim()) {
      return { valid: false, field: 'message', message: 'Pesan tidak boleh kosong.' };
    }
  }

  // Optional sender_email if supplied
  if (p.sender_email !== undefined && p.sender_email !== null) {
    if (typeof p.sender_email !== 'string' || !p.sender_email.trim()) {
      return { valid: false, field: 'sender_email', message: 'Email pengirim tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional sender_phone if supplied
  if (p.sender_phone !== undefined && p.sender_phone !== null) {
    if (typeof p.sender_phone !== 'string' || !p.sender_phone.trim()) {
      return { valid: false, field: 'sender_phone', message: 'Nomor telepon pengirim tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional company_name: must be string if supplied
  if (p.company_name !== undefined && p.company_name !== null) {
    if (typeof p.company_name !== 'string') {
      return { valid: false, field: 'company_name', message: 'Nama perusahaan harus berupa string.' };
    }
  }

  // Optional budget_range: must be string if supplied
  if (p.budget_range !== undefined && p.budget_range !== null) {
    if (typeof p.budget_range !== 'string') {
      return { valid: false, field: 'budget_range', message: 'Rentang anggaran (budget_range) harus berupa string.' };
    }
  }

  // Optional service_id: must be valid UUID if supplied
  if (p.service_id !== undefined && p.service_id !== null) {
    if (!isValidUuid(p.service_id)) {
      return { valid: false, field: 'service_id', message: 'Format service_id harus berupa UUID valid.' };
    }
  }

  // Optional service_package_id: must be valid UUID if supplied
  if (p.service_package_id !== undefined && p.service_package_id !== null) {
    if (!isValidUuid(p.service_package_id)) {
      return { valid: false, field: 'service_package_id', message: 'Format service_package_id harus berupa UUID valid.' };
    }
  }

  // Optional raw_payload: must be JSON-compatible value if supplied
  if (p.raw_payload !== undefined && p.raw_payload !== null) {
    if (!isJsonCompatible(p.raw_payload)) {
      return { valid: false, field: 'raw_payload', message: 'Nilai raw_payload harus kompatibel dengan format JSON.' };
    }
  }

  return { valid: true };
}

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidCalendarDate(value: unknown): boolean {
  if (typeof value !== 'string' || !ISO_DATE_REGEX.test(value)) {
    return false;
  }
  const parts = value.split('-');
  const y = Number(parts[0]);
  const m = Number(parts[1]);
  const d = Number(parts[2]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return false;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export const ALLOWED_CONVERT_INBOUND_FIELDS: ReadonlySet<string> = new Set([
  'inboundRequestId',
  'title',
  'clientId',
  'estimatedValue',
  'followUpDate',
  'notes',
]);

export interface ConvertInboundToLeadValidationInput {
  inboundRequestId?: unknown;
  title?: unknown;
  clientId?: unknown;
  estimatedValue?: unknown;
  followUpDate?: unknown;
  notes?: unknown;
}

export function validateConvertInboundToLeadInput(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, field: 'conversion', message: 'Payload konversi tidak valid.' };
  }

  // Reject any unknown or disallowed fields
  for (const key of Object.keys(input)) {
    if (!ALLOWED_CONVERT_INBOUND_FIELDS.has(key)) {
      return {
        valid: false,
        field: 'conversion',
        message: `Field '${key}' tidak dikenal atau tidak diizinkan pada konversi inbound request.`,
      };
    }
  }

  const p = input as ConvertInboundToLeadValidationInput;

  // inboundRequestId: required, valid UUID
  if (typeof p.inboundRequestId !== 'string' || !isValidUuid(p.inboundRequestId)) {
    return { valid: false, field: 'inboundRequestId', message: 'Format inboundRequestId harus berupa UUID valid.' };
  }

  // title: required, non-empty string
  if (typeof p.title !== 'string' || !p.title.trim()) {
    return { valid: false, field: 'title', message: 'Judul lead wajib diisi dan tidak boleh kosong.' };
  }

  // clientId: optional, valid UUID or null
  if (p.clientId !== undefined && p.clientId !== null) {
    if (!isValidUuid(p.clientId)) {
      return { valid: false, field: 'clientId', message: 'Format clientId harus berupa UUID valid.' };
    }
  }

  // estimatedValue: optional, finite number or null
  if (p.estimatedValue !== undefined && p.estimatedValue !== null) {
    if (typeof p.estimatedValue !== 'number' || !Number.isFinite(p.estimatedValue)) {
      return { valid: false, field: 'estimatedValue', message: 'Nilai estimasi (estimatedValue) harus berupa angka berhingga valid.' };
    }
  }

  // followUpDate: optional, valid calendar date or null
  if (p.followUpDate !== undefined && p.followUpDate !== null) {
    if (!isValidCalendarDate(p.followUpDate)) {
      return { valid: false, field: 'followUpDate', message: 'Format tanggal follow-up tidak valid atau bukan tanggal kalender valid (harus YYYY-MM-DD).' };
    }
  }

  // notes: optional string or null
  if (p.notes !== undefined && p.notes !== null) {
    if (typeof p.notes !== 'string') {
      return { valid: false, field: 'notes', message: 'Catatan harus berupa string.' };
    }
  }

  return { valid: true };
}
