/**
 * @file packages/business/src/lead-validation.ts
 * @description Boundary validation and pipeline transition logic for Ruang Digital Leads Domain
 * Requirements: MASTER_PRD.md §13 (Leads Pipeline / CRM)
 *               Database_Schema.md §1.9 (leads)
 *               Business_Rules.md (BR-LEAD-001 through BR-LEAD-006)
 */

export type LeadSource =
  | 'WEBSITE'
  | 'RFQ'
  | 'WHATSAPP'
  | 'REFERRAL'
  | 'INSTAGRAM'
  | 'PHONE'
  | 'MEETING'
  | 'MANUAL';

export type LeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'DISCUSSION'
  | 'QUALIFIED'
  | 'QUOTATION'
  | 'CONVERTED'
  | 'NOT_QUALIFIED'
  | 'LOST';

export const CANONICAL_LEAD_SOURCES: readonly LeadSource[] = [
  'WEBSITE',
  'RFQ',
  'WHATSAPP',
  'REFERRAL',
  'INSTAGRAM',
  'PHONE',
  'MEETING',
  'MANUAL',
] as const;

export const CANONICAL_LEAD_STATUSES: readonly LeadStatus[] = [
  'NEW',
  'CONTACTED',
  'DISCUSSION',
  'QUALIFIED',
  'QUOTATION',
  'CONVERTED',
  'NOT_QUALIFIED',
  'LOST',
] as const;

/**
 * Strict boundary allowlist for Lead Creation payload.
 * Prevents unknown, fabricated, or DB-managed fields (e.g. id, workspace_id, created_by, timestamps).
 */
export const ALLOWED_CREATE_LEAD_FIELDS: ReadonlySet<string> = new Set([
  'title',
  'contact_name',
  'source',
  'client_id',
  'contact_email',
  'contact_phone',
  'company_name',
  'estimated_value',
  'follow_up_date',
  'notes',
]);

/**
 * Strict boundary allowlist for Lead Update payload.
 * - inbound_request_id is disallowed (immutable origin reference).
 * - status is disallowed (status mutations MUST go through changeLeadStatus).
 * - archived_at is disallowed (archive mutations MUST go through archiveLead/reactivateLead).
 */
export const ALLOWED_UPDATE_LEAD_FIELDS: ReadonlySet<string> = new Set([
  'title',
  'contact_name',
  'source',
  'client_id',
  'contact_email',
  'contact_phone',
  'company_name',
  'estimated_value',
  'follow_up_date',
  'lost_reason',
  'notes',
]);

export type LeadValidationResult =
  | { valid: true }
  | { valid: false; field: string; message: string };

export interface CreateLeadValidationInput {
  title?: unknown;
  contact_name?: unknown;
  source?: unknown;
  client_id?: unknown;
  contact_email?: unknown;
  contact_phone?: unknown;
  company_name?: unknown;
  estimated_value?: unknown;
  follow_up_date?: unknown;
  notes?: unknown;
}

export interface UpdateLeadValidationInput {
  title?: unknown;
  contact_name?: unknown;
  source?: unknown;
  client_id?: unknown;
  contact_email?: unknown;
  contact_phone?: unknown;
  company_name?: unknown;
  estimated_value?: unknown;
  follow_up_date?: unknown;
  lost_reason?: unknown;
  notes?: unknown;
}

export function isCanonicalLeadSource(value: unknown): value is LeadSource {
  return typeof value === 'string' && (CANONICAL_LEAD_SOURCES as readonly string[]).includes(value);
}

export function isCanonicalLeadStatus(value: unknown): value is LeadStatus {
  return typeof value === 'string' && (CANONICAL_LEAD_STATUSES as readonly string[]).includes(value);
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function isValidUuid(value: unknown): boolean {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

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

/**
 * Validates lead creation input at application boundary.
 */
export function validateCreateLeadInput(input: unknown): LeadValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, field: 'lead', message: 'Payload data lead tidak valid.' };
  }

  // Reject any fabricated or unexpected fields
  for (const key of Object.keys(input)) {
    if (!ALLOWED_CREATE_LEAD_FIELDS.has(key)) {
      return {
        valid: false,
        field: 'lead',
        message: `Field '${key}' tidak dikenal atau tidak diizinkan pada pembuatan lead.`,
      };
    }
  }

  const p = input as CreateLeadValidationInput;

  // Title: required, non-empty
  if (typeof p.title !== 'string' || !p.title.trim()) {
    return { valid: false, field: 'title', message: 'Judul lead wajib diisi dan tidak boleh kosong.' };
  }

  // Contact name: required, non-empty
  if (typeof p.contact_name !== 'string' || !p.contact_name.trim()) {
    return { valid: false, field: 'contact_name', message: 'Nama kontak wajib diisi dan tidak boleh kosong.' };
  }

  // Source: required, must be canonical
  if (!isCanonicalLeadSource(p.source)) {
    return { valid: false, field: 'source', message: 'Sumber lead (source) tidak valid.' };
  }

  // Optional client_id: valid UUID if supplied
  if (p.client_id !== undefined && p.client_id !== null) {
    if (!isValidUuid(p.client_id)) {
      return { valid: false, field: 'client_id', message: 'Format client_id harus berupa UUID valid.' };
    }
  }

  // Optional contact_email: if supplied (not null/undefined), must be non-empty after trim
  if (p.contact_email !== undefined && p.contact_email !== null) {
    if (typeof p.contact_email !== 'string' || !p.contact_email.trim()) {
      return { valid: false, field: 'contact_email', message: 'Email kontak tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional contact_phone: if supplied (not null/undefined), must be non-empty after trim
  if (p.contact_phone !== undefined && p.contact_phone !== null) {
    if (typeof p.contact_phone !== 'string' || !p.contact_phone.trim()) {
      return { valid: false, field: 'contact_phone', message: 'Nomor telepon kontak tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional company_name: must be string if supplied
  if (p.company_name !== undefined && p.company_name !== null) {
    if (typeof p.company_name !== 'string') {
      return { valid: false, field: 'company_name', message: 'Nama perusahaan harus berupa string.' };
    }
  }

  // Optional notes: must be string if supplied
  if (p.notes !== undefined && p.notes !== null) {
    if (typeof p.notes !== 'string') {
      return { valid: false, field: 'notes', message: 'Catatan harus berupa string.' };
    }
  }

  // Optional estimated_value: must be a finite number or null
  if (p.estimated_value !== undefined && p.estimated_value !== null) {
    if (typeof p.estimated_value !== 'number' || !Number.isFinite(p.estimated_value)) {
      return { valid: false, field: 'estimated_value', message: 'Nilai estimasi (estimated_value) harus berupa angka berhingga valid.' };
    }
  }

  // Optional follow_up_date: must be valid calendar date string YYYY-MM-DD or null
  if (p.follow_up_date !== undefined && p.follow_up_date !== null) {
    if (!isValidCalendarDate(p.follow_up_date)) {
      return { valid: false, field: 'follow_up_date', message: 'Format tanggal follow up tidak valid atau bukan tanggal kalender valid (harus YYYY-MM-DD).' };
    }
  }

  return { valid: true };
}

/**
 * Validates lead update input at application boundary.
 */
export function validateUpdateLeadInput(input: unknown): LeadValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, field: 'lead', message: 'Payload pembaruan lead tidak valid.' };
  }

  // Reject any fabricated or unexpected fields
  for (const key of Object.keys(input)) {
    if (!ALLOWED_UPDATE_LEAD_FIELDS.has(key)) {
      return {
        valid: false,
        field: 'lead',
        message: `Field '${key}' tidak dikenal atau tidak diizinkan pada pembaruan lead.`,
      };
    }
  }

  const p = input as UpdateLeadValidationInput;

  // Title if supplied: non-empty
  if (p.title !== undefined) {
    if (typeof p.title !== 'string' || !p.title.trim()) {
      return { valid: false, field: 'title', message: 'Judul lead tidak boleh kosong.' };
    }
  }

  // Contact name if supplied: non-empty
  if (p.contact_name !== undefined) {
    if (typeof p.contact_name !== 'string' || !p.contact_name.trim()) {
      return { valid: false, field: 'contact_name', message: 'Nama kontak tidak boleh kosong.' };
    }
  }

  // Source if supplied: must be canonical
  if (p.source !== undefined) {
    if (!isCanonicalLeadSource(p.source)) {
      return { valid: false, field: 'source', message: 'Sumber lead (source) tidak valid.' };
    }
  }

  // Optional client_id: valid UUID if supplied
  if (p.client_id !== undefined && p.client_id !== null) {
    if (!isValidUuid(p.client_id)) {
      return { valid: false, field: 'client_id', message: 'Format client_id harus berupa UUID valid.' };
    }
  }

  // Optional contact_email if supplied
  if (p.contact_email !== undefined && p.contact_email !== null) {
    if (typeof p.contact_email !== 'string' || !p.contact_email.trim()) {
      return { valid: false, field: 'contact_email', message: 'Email kontak tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional contact_phone if supplied
  if (p.contact_phone !== undefined && p.contact_phone !== null) {
    if (typeof p.contact_phone !== 'string' || !p.contact_phone.trim()) {
      return { valid: false, field: 'contact_phone', message: 'Nomor telepon kontak tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional company_name: must be string if supplied
  if (p.company_name !== undefined && p.company_name !== null) {
    if (typeof p.company_name !== 'string') {
      return { valid: false, field: 'company_name', message: 'Nama perusahaan harus berupa string.' };
    }
  }

  // Optional notes: must be string if supplied
  if (p.notes !== undefined && p.notes !== null) {
    if (typeof p.notes !== 'string') {
      return { valid: false, field: 'notes', message: 'Catatan harus berupa string.' };
    }
  }

  // Optional lost_reason: must be string if supplied
  if (p.lost_reason !== undefined && p.lost_reason !== null) {
    if (typeof p.lost_reason !== 'string') {
      return { valid: false, field: 'lost_reason', message: 'Alasan kegagalan harus berupa string.' };
    }
  }

  // Optional estimated_value if supplied
  if (p.estimated_value !== undefined && p.estimated_value !== null) {
    if (typeof p.estimated_value !== 'number' || !Number.isFinite(p.estimated_value)) {
      return { valid: false, field: 'estimated_value', message: 'Nilai estimasi (estimated_value) harus berupa angka berhingga valid.' };
    }
  }

  // Optional follow_up_date if supplied
  if (p.follow_up_date !== undefined && p.follow_up_date !== null) {
    if (!isValidCalendarDate(p.follow_up_date)) {
      return { valid: false, field: 'follow_up_date', message: 'Format tanggal follow up tidak valid atau bukan tanggal kalender valid (harus YYYY-MM-DD).' };
    }
  }

  return { valid: true };
}

/**
 * Pipeline Transition Rules (BR-LEAD):
 *
 * Sequential forward progression stages:
 * NEW (0) -> CONTACTED (1) -> DISCUSSION (2) -> QUALIFIED (3) -> QUOTATION (4) -> CONVERTED (5)
 *
 * NOTE: Branch-origin rules are conservative application-layer assumptions because
 * canonical docs only designate NOT_QUALIFIED / LOST as branches.
 * - NOT_QUALIFIED: Allowed from NEW, CONTACTED, DISCUSSION
 * - LOST: Allowed from DISCUSSION, QUALIFIED, QUOTATION
 * - Terminal states CONVERTED, NOT_QUALIFIED, LOST cannot transition to another status
 * - Regressing backwards or skipping stages in the forward pipeline is strictly prohibited
 */
const FORWARD_STAGES: readonly LeadStatus[] = [
  'NEW',
  'CONTACTED',
  'DISCUSSION',
  'QUALIFIED',
  'QUOTATION',
  'CONVERTED',
] as const;

export function validateLeadStatusTransition(
  currentStatus: LeadStatus,
  targetStatus: LeadStatus,
  lostReason?: string | null
): LeadValidationResult {
  // No-op transition: same status is permitted
  if (currentStatus === targetStatus) {
    return { valid: true };
  }

  // Terminal states cannot transition to any other status
  if (currentStatus === 'CONVERTED') {
    return {
      valid: false,
      field: 'status',
      message: 'Lead yang sudah dikonversi (CONVERTED) tidak dapat diubah statusnya.',
    };
  }
  if (currentStatus === 'NOT_QUALIFIED') {
    return {
      valid: false,
      field: 'status',
      message: 'Lead yang berstatus NOT_QUALIFIED tidak dapat diubah statusnya.',
    };
  }
  if (currentStatus === 'LOST') {
    return {
      valid: false,
      field: 'status',
      message: 'Lead yang berstatus LOST tidak dapat diubah statusnya.',
    };
  }

  // Branching to NOT_QUALIFIED: allowed from pre-qualification stages
  if (targetStatus === 'NOT_QUALIFIED') {
    if (['NEW', 'CONTACTED', 'DISCUSSION'].includes(currentStatus)) {
      return { valid: true };
    }
    return {
      valid: false,
      field: 'status',
      message: `Lead pada tahap ${currentStatus} tidak dapat diubah menjadi NOT_QUALIFIED.`,
    };
  }

  // Branching to LOST: allowed once in discussion, qualification, or quotation
  if (targetStatus === 'LOST') {
    if (['DISCUSSION', 'QUALIFIED', 'QUOTATION'].includes(currentStatus)) {
      if (!lostReason || typeof lostReason !== 'string' || !lostReason.trim()) {
        return {
          valid: false,
          field: 'lost_reason',
          message: 'Alasan kegagalan (lost_reason) wajib diisi jika status bernilai LOST.',
        };
      }
      return { valid: true };
    }
    return {
      valid: false,
      field: 'status',
      message: `Lead pada tahap ${currentStatus} tidak dapat diubah menjadi LOST (hanya DISCUSSION, QUALIFIED, atau QUOTATION).`,
    };
  }

  // Forward pipeline transitions (must be strictly sequential)
  const currentIndex = FORWARD_STAGES.indexOf(currentStatus);
  const targetIndex = FORWARD_STAGES.indexOf(targetStatus);

  if (currentIndex !== -1 && targetIndex !== -1) {
    if (targetIndex === currentIndex + 1) {
      return { valid: true };
    }
    if (targetIndex > currentIndex + 1) {
      return {
        valid: false,
        field: 'status',
        message: `Transisi pipeline harus berurutan: tidak boleh melompati tahap dari ${currentStatus} ke ${targetStatus}.`,
      };
    }
    if (targetIndex < currentIndex) {
      return {
        valid: false,
        field: 'status',
        message: `Regresi status tidak diizinkan: tidak dapat kembali dari ${currentStatus} ke ${targetStatus}.`,
      };
    }
  }

  return {
    valid: false,
    field: 'status',
    message: `Transisi status tidak valid dari ${currentStatus} ke ${targetStatus}.`,
  };
}
