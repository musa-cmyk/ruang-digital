/**
 * @file packages/business/src/quotation-validation.ts
 * @description Boundary validation, commercial snapshot rules, and total calculation invariants for Quotations
 * Requirements: MASTER_PRD.md §14 (Quotations & Sales Pipeline)
 *               Database_Schema.md §1.7 (quotations, quotation_versions, quotation_items)
 *               Business_Rules.md (BR-QT-001 through BR-QT-010)
 */

export type QuotationStatus =
  | 'DRAFT'
  | 'ISSUED'
  | 'SENT'
  | 'NEGOTIATION'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'SUPERSEDED';

export interface CreateQuotationInput {
  client_id?: string | null;
  lead_id?: string | null;
}

export interface CreateQuotationVersionDraftInput {
  scope?: string | null;
  timeline?: string | null;
  payment_terms?: string | null;
  revision_terms?: string | null;
  valid_until?: string | null;
  discount?: number;
  tax?: number;
}

export interface UpdateDraftQuotationVersionInput {
  scope?: string | null;
  timeline?: string | null;
  payment_terms?: string | null;
  revision_terms?: string | null;
  valid_until?: string | null;
  discount?: number;
  tax?: number;
}

export interface CreateQuotationItemInput {
  description: string;
  quantity?: number;
  unit?: string;
  unit_price: number;
  discount?: number;
  sort_order?: number;
  service_id?: string | null;
  service_package_id?: string | null;
}

export interface UpdateQuotationItemInput {
  description?: string;
  quantity?: number;
  unit?: string;
  unit_price?: number;
  discount?: number;
  sort_order?: number;
  service_id?: string | null;
  service_package_id?: string | null;
}

export interface QuotationValidationError {
  code: 'VALIDATION_ERROR';
  message: string;
  field?: string;
}

export const CANONICAL_QUOTATION_STATUSES: readonly QuotationStatus[] = [
  'DRAFT',
  'ISSUED',
  'SENT',
  'NEGOTIATION',
  'ACCEPTED',
  'REJECTED',
  'EXPIRED',
  'CANCELLED',
  'SUPERSEDED',
] as const;

export const ALLOWED_CREATE_QUOTATION_FIELDS: ReadonlySet<string> = new Set([
  'client_id',
  'lead_id',
]);

export const ALLOWED_CREATE_VERSION_DRAFT_FIELDS: ReadonlySet<string> = new Set([
  'scope',
  'timeline',
  'payment_terms',
  'revision_terms',
  'valid_until',
  'discount',
  'tax',
]);

export const ALLOWED_UPDATE_VERSION_DRAFT_FIELDS: ReadonlySet<string> = new Set([
  'scope',
  'timeline',
  'payment_terms',
  'revision_terms',
  'valid_until',
  'discount',
  'tax',
]);

export const ALLOWED_CREATE_ITEM_FIELDS: ReadonlySet<string> = new Set([
  'description',
  'quantity',
  'unit',
  'unit_price',
  'discount',
  'sort_order',
  'service_id',
  'service_package_id',
]);

export const ALLOWED_UPDATE_ITEM_FIELDS: ReadonlySet<string> = new Set([
  'description',
  'quantity',
  'unit',
  'unit_price',
  'discount',
  'sort_order',
  'service_id',
  'service_package_id',
]);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function err(code: 'VALIDATION_ERROR', message: string, field?: string): { success: false; error: QuotationValidationError } {
  return {
    success: false,
    error: {
      code,
      message,
      ...(field ? { field } : {}),
    },
  };
}

function isValidCalendarDate(dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = parseInt(yearStr, 10);
  const month = parseInt(monthStr, 10);
  const day = parseInt(dayStr, 10);

  if (month < 1 || month > 12) return false;
  if (day < 1 || day > 31) return false;

  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function isCanonicalQuotationStatus(val: unknown): val is QuotationStatus {
  return (
    typeof val === 'string' &&
    CANONICAL_QUOTATION_STATUSES.includes(val as QuotationStatus)
  );
}

export function calculateItemTotal(quantity: number, unitPrice: number, discount: number = 0): number {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error('Kuantitas harus berupa angka positif.');
  }
  if (!Number.isFinite(unitPrice) || unitPrice < 0) {
    throw new Error('Harga satuan harus berupa angka non-negatif.');
  }
  if (!Number.isFinite(discount) || discount < 0) {
    throw new Error('Diskon harus berupa angka non-negatif.');
  }
  const gross = quantity * unitPrice;
  if (discount > gross) {
    throw new Error('Diskon item tidak boleh melebihi total kotor (quantity * unit_price).');
  }
  return Math.max(0, gross - discount);
}

export function calculateVersionTotal(subtotal: number, discount: number = 0, tax: number = 0): number {
  if (!Number.isFinite(subtotal) || subtotal < 0) {
    throw new Error('Subtotal harus berupa angka non-negatif.');
  }
  if (!Number.isFinite(discount) || discount < 0) {
    throw new Error('Diskon harus berupa angka non-negatif.');
  }
  if (!Number.isFinite(tax) || tax < 0) {
    throw new Error('Pajak harus berupa angka non-negatif.');
  }
  if (discount > subtotal) {
    throw new Error('Diskon versi penawaran tidak boleh melebihi subtotal.');
  }
  return Math.max(0, subtotal - discount) + tax;
}

export function validateCreateQuotationInput(
  raw: Record<string, unknown>
): { success: true; data: CreateQuotationInput } | { success: false; error: QuotationValidationError } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return err('VALIDATION_ERROR', 'Payload penawaran tidak valid.');
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_CREATE_QUOTATION_FIELDS.has(key)) {
      return err('VALIDATION_ERROR', `Field tidak diizinkan pada pembuatan penawaran: ${key}`, key);
    }
  }

  let clientId: string | null = null;
  let leadId: string | null = null;

  if (raw.client_id !== undefined && raw.client_id !== null) {
    if (typeof raw.client_id !== 'string' || !UUID_REGEX.test(raw.client_id.trim())) {
      return err('VALIDATION_ERROR', 'client_id harus berupa UUID yang valid.', 'client_id');
    }
    clientId = raw.client_id.trim();
  }

  if (raw.lead_id !== undefined && raw.lead_id !== null) {
    if (typeof raw.lead_id !== 'string' || !UUID_REGEX.test(raw.lead_id.trim())) {
      return err('VALIDATION_ERROR', 'lead_id harus berupa UUID yang valid.', 'lead_id');
    }
    leadId = raw.lead_id.trim();
  }

  if (!clientId && !leadId) {
    return err(
      'VALIDATION_ERROR',
      'Penawaran wajib ditautkan ke minimal salah satu dari Klien (client_id) atau Prospek (lead_id).'
    );
  }

  return {
    success: true,
    data: {
      client_id: clientId,
      lead_id: leadId,
    },
  };
}

export function validateCreateQuotationVersionDraftInput(
  raw: Record<string, unknown>
): { success: true; data: CreateQuotationVersionDraftInput } | { success: false; error: QuotationValidationError } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return err('VALIDATION_ERROR', 'Payload draft versi penawaran tidak valid.');
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_CREATE_VERSION_DRAFT_FIELDS.has(key)) {
      return err('VALIDATION_ERROR', `Field tidak diizinkan pada draft versi penawaran: ${key}`, key);
    }
  }

  // Type-checked optional strings
  if (raw.scope !== undefined && raw.scope !== null && typeof raw.scope !== 'string') {
    return err('VALIDATION_ERROR', 'scope harus berupa teks atau null.', 'scope');
  }
  if (raw.timeline !== undefined && raw.timeline !== null && typeof raw.timeline !== 'string') {
    return err('VALIDATION_ERROR', 'timeline harus berupa teks atau null.', 'timeline');
  }
  if (raw.payment_terms !== undefined && raw.payment_terms !== null && typeof raw.payment_terms !== 'string') {
    return err('VALIDATION_ERROR', 'payment_terms harus berupa teks atau null.', 'payment_terms');
  }
  if (raw.revision_terms !== undefined && raw.revision_terms !== null && typeof raw.revision_terms !== 'string') {
    return err('VALIDATION_ERROR', 'revision_terms harus berupa teks atau null.', 'revision_terms');
  }

  let validUntil: string | null = null;
  if (raw.valid_until !== undefined && raw.valid_until !== null) {
    if (typeof raw.valid_until !== 'string' || !isValidCalendarDate(raw.valid_until.trim())) {
      return err('VALIDATION_ERROR', 'valid_until harus berupa tanggal kalender nyata format YYYY-MM-DD.', 'valid_until');
    }
    validUntil = raw.valid_until.trim();
  }

  let discount = 0;
  if (raw.discount !== undefined && raw.discount !== null) {
    if (typeof raw.discount !== 'number' || !Number.isFinite(raw.discount) || raw.discount < 0) {
      return err('VALIDATION_ERROR', 'Diskon harus berupa angka berhingga non-negatif.', 'discount');
    }
    discount = raw.discount;
  }

  let tax = 0;
  if (raw.tax !== undefined && raw.tax !== null) {
    if (typeof raw.tax !== 'number' || !Number.isFinite(raw.tax) || raw.tax < 0) {
      return err('VALIDATION_ERROR', 'Pajak harus berupa angka berhingga non-negatif.', 'tax');
    }
    tax = raw.tax;
  }

  return {
    success: true,
    data: {
      scope: typeof raw.scope === 'string' ? raw.scope.trim() || null : null,
      timeline: typeof raw.timeline === 'string' ? raw.timeline.trim() || null : null,
      payment_terms: typeof raw.payment_terms === 'string' ? raw.payment_terms.trim() || null : null,
      revision_terms: typeof raw.revision_terms === 'string' ? raw.revision_terms.trim() || null : null,
      valid_until: validUntil,
      discount,
      tax,
    },
  };
}

export function validateUpdateDraftQuotationVersionInput(
  raw: Record<string, unknown>
): { success: true; data: UpdateDraftQuotationVersionInput } | { success: false; error: QuotationValidationError } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return err('VALIDATION_ERROR', 'Payload update draft versi tidak valid.');
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_UPDATE_VERSION_DRAFT_FIELDS.has(key)) {
      return err('VALIDATION_ERROR', `Field tidak diizinkan pada update draft versi: ${key}`, key);
    }
  }

  const out: UpdateDraftQuotationVersionInput = {};

  if (raw.scope !== undefined) {
    if (raw.scope !== null && typeof raw.scope !== 'string') {
      return err('VALIDATION_ERROR', 'scope harus berupa teks atau null.', 'scope');
    }
    out.scope = typeof raw.scope === 'string' ? raw.scope.trim() || null : null;
  }
  if (raw.timeline !== undefined) {
    if (raw.timeline !== null && typeof raw.timeline !== 'string') {
      return err('VALIDATION_ERROR', 'timeline harus berupa teks atau null.', 'timeline');
    }
    out.timeline = typeof raw.timeline === 'string' ? raw.timeline.trim() || null : null;
  }
  if (raw.payment_terms !== undefined) {
    if (raw.payment_terms !== null && typeof raw.payment_terms !== 'string') {
      return err('VALIDATION_ERROR', 'payment_terms harus berupa teks atau null.', 'payment_terms');
    }
    out.payment_terms = typeof raw.payment_terms === 'string' ? raw.payment_terms.trim() || null : null;
  }
  if (raw.revision_terms !== undefined) {
    if (raw.revision_terms !== null && typeof raw.revision_terms !== 'string') {
      return err('VALIDATION_ERROR', 'revision_terms harus berupa teks atau null.', 'revision_terms');
    }
    out.revision_terms = typeof raw.revision_terms === 'string' ? raw.revision_terms.trim() || null : null;
  }
  if (raw.valid_until !== undefined) {
    if (raw.valid_until !== null && (typeof raw.valid_until !== 'string' || !isValidCalendarDate(raw.valid_until.trim()))) {
      return err('VALIDATION_ERROR', 'valid_until harus berupa tanggal kalender nyata format YYYY-MM-DD atau null.', 'valid_until');
    }
    out.valid_until = raw.valid_until ? raw.valid_until.trim() : null;
  }
  if (raw.discount !== undefined) {
    if (typeof raw.discount !== 'number' || !Number.isFinite(raw.discount) || raw.discount < 0) {
      return err('VALIDATION_ERROR', 'Diskon harus berupa angka berhingga non-negatif.', 'discount');
    }
    out.discount = raw.discount;
  }
  if (raw.tax !== undefined) {
    if (typeof raw.tax !== 'number' || !Number.isFinite(raw.tax) || raw.tax < 0) {
      return err('VALIDATION_ERROR', 'Pajak harus berupa angka berhingga non-negatif.', 'tax');
    }
    out.tax = raw.tax;
  }

  return { success: true, data: out };
}

export function validateCreateQuotationItemInput(
  raw: Record<string, unknown>
): { success: true; data: CreateQuotationItemInput } | { success: false; error: QuotationValidationError } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return err('VALIDATION_ERROR', 'Payload item penawaran tidak valid.');
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_CREATE_ITEM_FIELDS.has(key)) {
      return err('VALIDATION_ERROR', `Field tidak diizinkan pada item penawaran: ${key}`, key);
    }
  }

  if (typeof raw.description !== 'string' || !raw.description.trim()) {
    return err('VALIDATION_ERROR', 'Deskripsi item penawaran wajib diisi.', 'description');
  }

  let quantity = 1;
  if (raw.quantity !== undefined && raw.quantity !== null) {
    if (typeof raw.quantity !== 'number' || !Number.isFinite(raw.quantity) || raw.quantity <= 0) {
      return err('VALIDATION_ERROR', 'Kuantitas item harus berupa angka berhingga lebih dari nol.', 'quantity');
    }
    quantity = raw.quantity;
  }

  let unit = 'item';
  if (raw.unit !== undefined && raw.unit !== null) {
    if (typeof raw.unit !== 'string' || !raw.unit.trim()) {
      return err('VALIDATION_ERROR', 'Satuan (unit) tidak boleh string kosong.', 'unit');
    }
    unit = raw.unit.trim();
  }

  if (typeof raw.unit_price !== 'number' || !Number.isFinite(raw.unit_price) || raw.unit_price < 0) {
    return err('VALIDATION_ERROR', 'Harga satuan (unit_price) harus berupa angka berhingga >= 0.', 'unit_price');
  }
  const unitPrice = raw.unit_price;

  let discount = 0;
  if (raw.discount !== undefined && raw.discount !== null) {
    if (typeof raw.discount !== 'number' || !Number.isFinite(raw.discount) || raw.discount < 0) {
      return err('VALIDATION_ERROR', 'Diskon item harus berupa angka berhingga non-negatif.', 'discount');
    }
    discount = raw.discount;
  }

  if (discount > quantity * unitPrice) {
    return err(
      'VALIDATION_ERROR',
      'Diskon item tidak boleh melebihi total kotor (quantity * unit_price).',
      'discount'
    );
  }

  let sortOrder = 0;
  if (raw.sort_order !== undefined && raw.sort_order !== null) {
    if (typeof raw.sort_order !== 'number' || !Number.isInteger(raw.sort_order) || raw.sort_order < 0) {
      return err('VALIDATION_ERROR', 'sort_order harus berupa bilangan bulat non-negatif.', 'sort_order');
    }
    sortOrder = raw.sort_order;
  }

  let serviceId: string | null = null;
  if (raw.service_id !== undefined && raw.service_id !== null) {
    if (typeof raw.service_id !== 'string' || !UUID_REGEX.test(raw.service_id.trim())) {
      return err('VALIDATION_ERROR', 'service_id harus berupa UUID yang valid.', 'service_id');
    }
    serviceId = raw.service_id.trim();
  }

  let packageId: string | null = null;
  if (raw.service_package_id !== undefined && raw.service_package_id !== null) {
    if (typeof raw.service_package_id !== 'string' || !UUID_REGEX.test(raw.service_package_id.trim())) {
      return err('VALIDATION_ERROR', 'service_package_id harus berupa UUID yang valid.', 'service_package_id');
    }
    packageId = raw.service_package_id.trim();
  }

  return {
    success: true,
    data: {
      description: raw.description.trim(),
      quantity,
      unit,
      unit_price: unitPrice,
      discount,
      sort_order: sortOrder,
      service_id: serviceId,
      service_package_id: packageId,
    },
  };
}

export function validateUpdateQuotationItemInput(
  raw: Record<string, unknown>
): { success: true; data: UpdateQuotationItemInput } | { success: false; error: QuotationValidationError } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return err('VALIDATION_ERROR', 'Payload update item tidak valid.');
  }

  for (const key of Object.keys(raw)) {
    if (!ALLOWED_UPDATE_ITEM_FIELDS.has(key)) {
      return err('VALIDATION_ERROR', `Field tidak diizinkan pada update item: ${key}`, key);
    }
  }

  const out: UpdateQuotationItemInput = {};

  if (raw.description !== undefined) {
    if (typeof raw.description !== 'string' || !raw.description.trim()) {
      return err('VALIDATION_ERROR', 'Deskripsi item tidak boleh kosong.', 'description');
    }
    out.description = raw.description.trim();
  }

  if (raw.quantity !== undefined) {
    if (typeof raw.quantity !== 'number' || !Number.isFinite(raw.quantity) || raw.quantity <= 0) {
      return err('VALIDATION_ERROR', 'Kuantitas item harus berupa angka berhingga lebih dari 0.', 'quantity');
    }
    out.quantity = raw.quantity;
  }

  if (raw.unit !== undefined) {
    if (typeof raw.unit !== 'string' || !raw.unit.trim()) {
      return err('VALIDATION_ERROR', 'Satuan tidak boleh kosong.', 'unit');
    }
    out.unit = raw.unit.trim();
  }

  if (raw.unit_price !== undefined) {
    if (typeof raw.unit_price !== 'number' || !Number.isFinite(raw.unit_price) || raw.unit_price < 0) {
      return err('VALIDATION_ERROR', 'Harga satuan harus berupa angka berhingga >= 0.', 'unit_price');
    }
    out.unit_price = raw.unit_price;
  }

  if (raw.discount !== undefined) {
    if (typeof raw.discount !== 'number' || !Number.isFinite(raw.discount) || raw.discount < 0) {
      return err('VALIDATION_ERROR', 'Diskon harus berupa angka berhingga >= 0.', 'discount');
    }
    out.discount = raw.discount;
  }

  if (raw.sort_order !== undefined) {
    if (typeof raw.sort_order !== 'number' || !Number.isInteger(raw.sort_order) || raw.sort_order < 0) {
      return err('VALIDATION_ERROR', 'sort_order harus non-negatif.', 'sort_order');
    }
    out.sort_order = raw.sort_order;
  }

  if (raw.service_id !== undefined) {
    if (raw.service_id !== null && (typeof raw.service_id !== 'string' || !UUID_REGEX.test(raw.service_id.trim()))) {
      return err('VALIDATION_ERROR', 'service_id harus UUID valid atau null.', 'service_id');
    }
    out.service_id = raw.service_id ? raw.service_id.trim() : null;
  }

  if (raw.service_package_id !== undefined) {
    if (
      raw.service_package_id !== null &&
      (typeof raw.service_package_id !== 'string' || !UUID_REGEX.test(raw.service_package_id.trim()))
    ) {
      return err('VALIDATION_ERROR', 'service_package_id harus UUID valid atau null.', 'service_package_id');
    }
    out.service_package_id = raw.service_package_id ? raw.service_package_id.trim() : null;
  }

  return { success: true, data: out };
}
