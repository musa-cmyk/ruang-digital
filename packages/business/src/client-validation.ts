/**
 * @file packages/business/src/client-validation.ts
 * @description Boundary validation logic for Ruang Digital Clients, Contacts, and Communications
 * Requirements: MASTER_PRD.md §13 (Clients & CRM)
 *               Database_Schema.md §1.6, §1.7, §1.8
 */

export type ClientType = 'INDIVIDUAL' | 'COMPANY' | 'ORGANIZATION';
export type ClientStatus = 'ACTIVE' | 'ARCHIVED';
export type CommunicationType = 'INBOUND' | 'OUTBOUND';

export const CANONICAL_CLIENT_TYPES: readonly ClientType[] = [
  'INDIVIDUAL',
  'COMPANY',
  'ORGANIZATION',
] as const;

export const CANONICAL_COMMUNICATION_TYPES: readonly CommunicationType[] = [
  'INBOUND',
  'OUTBOUND',
] as const;

export type ClientValidationResult =
  | { valid: true }
  | { valid: false; field: string; message: string };

export type ValidationResult = ClientValidationResult;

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

// =============================================================================
// 1. Client Validation
// =============================================================================

export const ALLOWED_CREATE_CLIENT_FIELDS: ReadonlySet<string> = new Set([
  'name',
  'type',
  'email',
  'phone',
  'address',
  'tax_id',
  'notes',
]);

export const ALLOWED_UPDATE_CLIENT_FIELDS: ReadonlySet<string> = new Set([
  'name',
  'type',
  'email',
  'phone',
  'address',
  'tax_id',
  'notes',
]);

export function isCanonicalClientType(value: unknown): value is ClientType {
  return typeof value === 'string' && (CANONICAL_CLIENT_TYPES as readonly string[]).includes(value);
}

export function validateCreateClientInput(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, field: 'client', message: 'Payload data klien tidak valid.' };
  }

  for (const key of Object.keys(input)) {
    if (!ALLOWED_CREATE_CLIENT_FIELDS.has(key)) {
      return {
        valid: false,
        field: 'client',
        message: `Field '${key}' tidak dikenal atau tidak diizinkan pada pembuatan klien.`,
      };
    }
  }

  const p = input as Record<string, unknown>;

  // Name: required, non-empty string
  if (typeof p.name !== 'string' || !p.name.trim()) {
    return { valid: false, field: 'name', message: 'Nama klien wajib diisi dan tidak boleh kosong.' };
  }

  // Type: required, must be canonical
  if (!isCanonicalClientType(p.type)) {
    return { valid: false, field: 'type', message: 'Tipe klien tidak valid (harus INDIVIDUAL, COMPANY, atau ORGANIZATION).' };
  }

  // Optional email
  if (p.email !== undefined && p.email !== null) {
    if (typeof p.email !== 'string' || !p.email.trim()) {
      return { valid: false, field: 'email', message: 'Email klien tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional phone
  if (p.phone !== undefined && p.phone !== null) {
    if (typeof p.phone !== 'string' || !p.phone.trim()) {
      return { valid: false, field: 'phone', message: 'Nomor telepon klien tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional address
  if (p.address !== undefined && p.address !== null) {
    if (typeof p.address !== 'string') {
      return { valid: false, field: 'address', message: 'Alamat klien harus berupa string.' };
    }
  }

  // Optional tax_id
  if (p.tax_id !== undefined && p.tax_id !== null) {
    if (typeof p.tax_id !== 'string') {
      return { valid: false, field: 'tax_id', message: 'NPWP/Tax ID klien harus berupa string.' };
    }
  }

  // Optional notes
  if (p.notes !== undefined && p.notes !== null) {
    if (typeof p.notes !== 'string') {
      return { valid: false, field: 'notes', message: 'Catatan klien harus berupa string.' };
    }
  }

  return { valid: true };
}

export function validateUpdateClientInput(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, field: 'client', message: 'Payload pembaruan klien tidak valid.' };
  }

  for (const key of Object.keys(input)) {
    if (!ALLOWED_UPDATE_CLIENT_FIELDS.has(key)) {
      return {
        valid: false,
        field: 'client',
        message: `Field '${key}' tidak dikenal atau tidak diizinkan pada pembaruan klien.`,
      };
    }
  }

  const p = input as Record<string, unknown>;

  // Name if supplied
  if (p.name !== undefined) {
    if (typeof p.name !== 'string' || !p.name.trim()) {
      return { valid: false, field: 'name', message: 'Nama klien tidak boleh kosong.' };
    }
  }

  // Type if supplied
  if (p.type !== undefined) {
    if (!isCanonicalClientType(p.type)) {
      return { valid: false, field: 'type', message: 'Tipe klien tidak valid.' };
    }
  }

  // Optional email if supplied
  if (p.email !== undefined && p.email !== null) {
    if (typeof p.email !== 'string' || !p.email.trim()) {
      return { valid: false, field: 'email', message: 'Email klien tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional phone if supplied
  if (p.phone !== undefined && p.phone !== null) {
    if (typeof p.phone !== 'string' || !p.phone.trim()) {
      return { valid: false, field: 'phone', message: 'Nomor telepon klien tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional address if supplied
  if (p.address !== undefined && p.address !== null) {
    if (typeof p.address !== 'string') {
      return { valid: false, field: 'address', message: 'Alamat klien harus berupa string.' };
    }
  }

  // Optional tax_id if supplied
  if (p.tax_id !== undefined && p.tax_id !== null) {
    if (typeof p.tax_id !== 'string') {
      return { valid: false, field: 'tax_id', message: 'NPWP/Tax ID klien harus berupa string.' };
    }
  }

  // Optional notes if supplied
  if (p.notes !== undefined && p.notes !== null) {
    if (typeof p.notes !== 'string') {
      return { valid: false, field: 'notes', message: 'Catatan klien harus berupa string.' };
    }
  }

  return { valid: true };
}

// =============================================================================
// 2. Client Contact Validation
// =============================================================================

export const ALLOWED_CREATE_CONTACT_FIELDS: ReadonlySet<string> = new Set([
  'name',
  'position',
  'email',
  'phone',
  'is_primary',
  'notes',
]);

export const ALLOWED_UPDATE_CONTACT_FIELDS: ReadonlySet<string> = new Set([
  'name',
  'position',
  'email',
  'phone',
  'is_primary',
  'notes',
]);

export function validateCreateContactInput(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, field: 'contact', message: 'Payload kontak klien tidak valid.' };
  }

  for (const key of Object.keys(input)) {
    if (!ALLOWED_CREATE_CONTACT_FIELDS.has(key)) {
      return {
        valid: false,
        field: 'contact',
        message: `Field '${key}' tidak dikenal atau tidak diizinkan pada pembuatan kontak.`,
      };
    }
  }

  const p = input as Record<string, unknown>;

  // Name: required, non-empty
  if (typeof p.name !== 'string' || !p.name.trim()) {
    return { valid: false, field: 'name', message: 'Nama kontak wajib diisi dan tidak boleh kosong.' };
  }

  // Optional position: must be string if supplied
  if (p.position !== undefined && p.position !== null) {
    if (typeof p.position !== 'string') {
      return { valid: false, field: 'position', message: 'Posisi kontak harus berupa string.' };
    }
  }

  // Optional email
  if (p.email !== undefined && p.email !== null) {
    if (typeof p.email !== 'string' || !p.email.trim()) {
      return { valid: false, field: 'email', message: 'Email kontak tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional phone
  if (p.phone !== undefined && p.phone !== null) {
    if (typeof p.phone !== 'string' || !p.phone.trim()) {
      return { valid: false, field: 'phone', message: 'Nomor telepon kontak tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional is_primary: must be boolean if supplied
  if (p.is_primary !== undefined && typeof p.is_primary !== 'boolean') {
    return { valid: false, field: 'is_primary', message: 'Nilai is_primary harus berupa boolean.' };
  }

  // Optional notes: must be string if supplied
  if (p.notes !== undefined && p.notes !== null) {
    if (typeof p.notes !== 'string') {
      return { valid: false, field: 'notes', message: 'Catatan kontak harus berupa string.' };
    }
  }

  return { valid: true };
}

export function validateUpdateContactInput(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, field: 'contact', message: 'Payload pembaruan kontak tidak valid.' };
  }

  for (const key of Object.keys(input)) {
    if (!ALLOWED_UPDATE_CONTACT_FIELDS.has(key)) {
      return {
        valid: false,
        field: 'contact',
        message: `Field '${key}' tidak dikenal atau tidak diizinkan pada pembaruan kontak.`,
      };
    }
  }

  const p = input as Record<string, unknown>;

  // Name if supplied
  if (p.name !== undefined) {
    if (typeof p.name !== 'string' || !p.name.trim()) {
      return { valid: false, field: 'name', message: 'Nama kontak tidak boleh kosong.' };
    }
  }

  // Optional position: must be string if supplied
  if (p.position !== undefined && p.position !== null) {
    if (typeof p.position !== 'string') {
      return { valid: false, field: 'position', message: 'Posisi kontak harus berupa string.' };
    }
  }

  // Optional email if supplied
  if (p.email !== undefined && p.email !== null) {
    if (typeof p.email !== 'string' || !p.email.trim()) {
      return { valid: false, field: 'email', message: 'Email kontak tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // Optional phone if supplied
  if (p.phone !== undefined && p.phone !== null) {
    if (typeof p.phone !== 'string' || !p.phone.trim()) {
      return { valid: false, field: 'phone', message: 'Nomor telepon kontak tidak boleh berupa string kosong jika disediakan.' };
    }
  }

  // is_primary if supplied
  if (p.is_primary !== undefined && typeof p.is_primary !== 'boolean') {
    return { valid: false, field: 'is_primary', message: 'Nilai is_primary harus berupa boolean.' };
  }

  // Optional notes: must be string if supplied
  if (p.notes !== undefined && p.notes !== null) {
    if (typeof p.notes !== 'string') {
      return { valid: false, field: 'notes', message: 'Catatan kontak harus berupa string.' };
    }
  }

  return { valid: true };
}

// =============================================================================
// 3. Client Communication Validation
// =============================================================================

export const ALLOWED_CREATE_COMMUNICATION_FIELDS: ReadonlySet<string> = new Set([
  'channel',
  'type',
  'summary',
  'follow_up_date',
  'communication_at',
  'project_id',
  'lead_id',
]);

export const ALLOWED_UPDATE_COMMUNICATION_FIELDS: ReadonlySet<string> = new Set([
  'channel',
  'type',
  'summary',
  'follow_up_date',
  'communication_at',
  'project_id',
  'lead_id',
]);

export function isCanonicalCommunicationType(value: unknown): value is CommunicationType {
  return typeof value === 'string' && (CANONICAL_COMMUNICATION_TYPES as readonly string[]).includes(value);
}

export function validateCreateCommunicationInput(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, field: 'communication', message: 'Payload komunikasi tidak valid.' };
  }

  for (const key of Object.keys(input)) {
    if (!ALLOWED_CREATE_COMMUNICATION_FIELDS.has(key)) {
      return {
        valid: false,
        field: 'communication',
        message: `Field '${key}' tidak dikenal atau tidak diizinkan pada komunikasi klien.`,
      };
    }
  }

  const p = input as Record<string, unknown>;

  // Channel: required, non-empty
  if (typeof p.channel !== 'string' || !p.channel.trim()) {
    return { valid: false, field: 'channel', message: 'Saluran (channel) komunikasi wajib diisi.' };
  }

  // Type: required, INBOUND or OUTBOUND
  if (!isCanonicalCommunicationType(p.type)) {
    return { valid: false, field: 'type', message: 'Tipe komunikasi tidak valid (harus INBOUND atau OUTBOUND).' };
  }

  // Summary: required, non-empty
  if (typeof p.summary !== 'string' || !p.summary.trim()) {
    return { valid: false, field: 'summary', message: 'Ringkasan (summary) komunikasi wajib diisi.' };
  }

  // Optional project_id: must be valid UUID if supplied
  if (p.project_id !== undefined && p.project_id !== null) {
    if (!isValidUuid(p.project_id)) {
      return { valid: false, field: 'project_id', message: 'Format project_id harus berupa UUID valid.' };
    }
  }

  // Optional lead_id: must be valid UUID if supplied
  if (p.lead_id !== undefined && p.lead_id !== null) {
    if (!isValidUuid(p.lead_id)) {
      return { valid: false, field: 'lead_id', message: 'Format lead_id harus berupa UUID valid.' };
    }
  }

  // Optional follow_up_date: must be valid calendar date
  if (p.follow_up_date !== undefined && p.follow_up_date !== null) {
    if (!isValidCalendarDate(p.follow_up_date)) {
      return { valid: false, field: 'follow_up_date', message: 'Format tanggal follow up tidak valid atau bukan tanggal kalender valid (harus YYYY-MM-DD).' };
    }
  }

  // Optional communication_at: must be parseable timestamp string
  if (p.communication_at !== undefined && p.communication_at !== null) {
    if (typeof p.communication_at !== 'string' || isNaN(Date.parse(p.communication_at))) {
      return { valid: false, field: 'communication_at', message: 'Format waktu komunikasi tidak valid.' };
    }
  }

  return { valid: true };
}

export function validateUpdateCommunicationInput(input: unknown): ValidationResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { valid: false, field: 'communication', message: 'Payload pembaruan komunikasi tidak valid.' };
  }

  for (const key of Object.keys(input)) {
    if (!ALLOWED_UPDATE_COMMUNICATION_FIELDS.has(key)) {
      return {
        valid: false,
        field: 'communication',
        message: `Field '${key}' tidak dikenal atau tidak diizinkan pada pembaruan komunikasi.`,
      };
    }
  }

  const p = input as Record<string, unknown>;

  // Channel if supplied
  if (p.channel !== undefined) {
    if (typeof p.channel !== 'string' || !p.channel.trim()) {
      return { valid: false, field: 'channel', message: 'Saluran (channel) komunikasi tidak boleh kosong.' };
    }
  }

  // Type if supplied
  if (p.type !== undefined) {
    if (!isCanonicalCommunicationType(p.type)) {
      return { valid: false, field: 'type', message: 'Tipe komunikasi tidak valid.' };
    }
  }

  // Summary if supplied
  if (p.summary !== undefined) {
    if (typeof p.summary !== 'string' || !p.summary.trim()) {
      return { valid: false, field: 'summary', message: 'Ringkasan (summary) komunikasi tidak boleh kosong.' };
    }
  }

  // Optional project_id if supplied
  if (p.project_id !== undefined && p.project_id !== null) {
    if (!isValidUuid(p.project_id)) {
      return { valid: false, field: 'project_id', message: 'Format project_id harus berupa UUID valid.' };
    }
  }

  // Optional lead_id if supplied
  if (p.lead_id !== undefined && p.lead_id !== null) {
    if (!isValidUuid(p.lead_id)) {
      return { valid: false, field: 'lead_id', message: 'Format lead_id harus berupa UUID valid.' };
    }
  }

  // Optional follow_up_date if supplied
  if (p.follow_up_date !== undefined && p.follow_up_date !== null) {
    if (!isValidCalendarDate(p.follow_up_date)) {
      return { valid: false, field: 'follow_up_date', message: 'Format tanggal follow up tidak valid atau bukan tanggal kalender valid (harus YYYY-MM-DD).' };
    }
  }

  // Optional communication_at if supplied
  if (p.communication_at !== undefined && p.communication_at !== null) {
    if (typeof p.communication_at !== 'string' || isNaN(Date.parse(p.communication_at))) {
      return { valid: false, field: 'communication_at', message: 'Format waktu komunikasi tidak valid.' };
    }
  }

  return { valid: true };
}
