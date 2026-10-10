/**
 * @file packages/business/src/settings-validation.ts
 * @description Boundary validation logic for Ruang Digital Business Settings
 */

export type ValidationResult =
  | { valid: true }
  | { valid: false; field: string; message: string };

export type BankAccountStatus = 'ACTIVE' | 'ARCHIVED';

export interface BusinessProfileValidationInput {
  business_name?: unknown;
  email?: unknown;
  phone?: unknown;
  address?: unknown;
  legal_name?: unknown;
  whatsapp_number?: unknown;
  logo_url?: unknown;
  website_url?: unknown;
  tax_id?: unknown;
}

export interface WorkspaceSettingsValidationInput {
  name?: unknown;
  currency?: unknown;
  timezone?: unknown;
  locale?: unknown;
}

export interface CreateBankAccountValidationInput {
  bank_name?: unknown;
  account_number?: unknown;
  account_holder_name?: unknown;
  branch?: unknown;
  is_default?: unknown;
}

export interface UpdateBankAccountValidationInput {
  bank_name?: unknown;
  account_number?: unknown;
  account_holder_name?: unknown;
  branch?: unknown;
}

const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const CURRENCY_REGEX = /^[A-Za-z]{3}$/;
const VALID_BANK_STATUSES: readonly BankAccountStatus[] = ['ACTIVE', 'ARCHIVED'] as const;

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function isValidOptionalString(val: unknown): boolean {
  return val === undefined || val === null || typeof val === 'string';
}

/**
 * Validates Business Profile mutation payload at application boundary.
 * Rules:
 * - business_name non-empty string
 * - email non-empty string matching email regex
 * - phone non-empty string
 * - address non-empty string
 * - optional fields, if provided, must be strings
 */
export function validateBusinessProfileInput(
  input: unknown
): ValidationResult {
  if (!input || typeof input !== 'object') {
    return { valid: false, field: 'business_name', message: 'Data profil bisnis tidak valid.' };
  }

  const p = input as BusinessProfileValidationInput;

  if (typeof p.business_name !== 'string' || !p.business_name.trim()) {
    return { valid: false, field: 'business_name', message: 'Nama bisnis wajib berupa teks dan tidak boleh kosong.' };
  }

  if (typeof p.email !== 'string' || !p.email.trim()) {
    return { valid: false, field: 'email', message: 'Email bisnis wajib berupa teks dan tidak boleh kosong.' };
  }

  if (!EMAIL_REGEX.test(p.email.trim())) {
    return { valid: false, field: 'email', message: 'Format email tidak valid.' };
  }

  if (typeof p.phone !== 'string' || !p.phone.trim()) {
    return { valid: false, field: 'phone', message: 'Nomor telepon bisnis wajib berupa teks dan tidak boleh kosong.' };
  }

  if (typeof p.address !== 'string' || !p.address.trim()) {
    return { valid: false, field: 'address', message: 'Alamat operasional bisnis wajib berupa teks dan tidak boleh kosong.' };
  }

  if (!isValidOptionalString(p.legal_name)) {
    return { valid: false, field: 'legal_name', message: 'Nama legal harus berupa teks jika disediakan.' };
  }

  if (!isValidOptionalString(p.whatsapp_number)) {
    return { valid: false, field: 'whatsapp_number', message: 'Nomor WhatsApp harus berupa teks jika disediakan.' };
  }

  if (!isValidOptionalString(p.logo_url)) {
    return { valid: false, field: 'logo_url', message: 'URL logo harus berupa teks jika disediakan.' };
  }

  if (!isValidOptionalString(p.website_url)) {
    return { valid: false, field: 'website_url', message: 'URL website harus berupa teks jika disediakan.' };
  }

  if (!isValidOptionalString(p.tax_id)) {
    return { valid: false, field: 'tax_id', message: 'NPWP / Tax ID harus berupa teks jika disediakan.' };
  }

  return { valid: true };
}

/**
 * Validates Workspace Business Settings operational defaults at application boundary.
 * Rules:
 * - name non-empty string
 * - currency exactly 3 alphabetic characters (e.g. IDR, USD)
 * - timezone non-empty string
 * - locale non-empty string
 */
export function validateWorkspaceSettingsInput(
  input: unknown
): ValidationResult {
  if (!input || typeof input !== 'object') {
    return { valid: false, field: 'name', message: 'Data pengaturan workspace tidak valid.' };
  }

  const w = input as WorkspaceSettingsValidationInput;

  if (typeof w.name !== 'string' || !w.name.trim()) {
    return { valid: false, field: 'name', message: 'Nama workspace wajib diisi.' };
  }

  if (typeof w.currency !== 'string' || !CURRENCY_REGEX.test(w.currency.trim())) {
    return {
      valid: false,
      field: 'currency',
      message: 'Mata uang default harus berupa kode 3 huruf alfabet (contoh: IDR, USD).',
    };
  }

  if (typeof w.timezone !== 'string' || !w.timezone.trim()) {
    return { valid: false, field: 'timezone', message: 'Zona waktu default wajib ditentukan.' };
  }

  if (typeof w.locale !== 'string' || !w.locale.trim()) {
    return { valid: false, field: 'locale', message: 'Bahasa / locale default wajib ditentukan.' };
  }

  return { valid: true };
}

/**
 * Normalizes currency to 3-letter uppercase.
 */
export function normalizeCurrency(currency: string): string {
  return currency.trim().toUpperCase();
}

/**
 * Validates Bank Account creation input at application boundary.
 * Rules:
 * - bank_name non-empty string
 * - account_number non-empty string
 * - account_holder_name non-empty string
 * - branch optional string
 */
export function validateCreateBankAccountInput(
  input: unknown
): ValidationResult {
  if (!input || typeof input !== 'object') {
    return { valid: false, field: 'bank_name', message: 'Data rekening bank tidak valid.' };
  }

  const b = input as CreateBankAccountValidationInput;

  if (typeof b.bank_name !== 'string' || !b.bank_name.trim()) {
    return { valid: false, field: 'bank_name', message: 'Nama bank wajib berupa teks dan tidak boleh kosong.' };
  }

  if (typeof b.account_number !== 'string' || !b.account_number.trim()) {
    return { valid: false, field: 'account_number', message: 'Nomor rekening wajib berupa teks dan tidak boleh kosong.' };
  }

  if (typeof b.account_holder_name !== 'string' || !b.account_holder_name.trim()) {
    return { valid: false, field: 'account_holder_name', message: 'Nama pemilik rekening wajib berupa teks dan tidak boleh kosong.' };
  }

  if (b.is_default !== undefined && typeof b.is_default !== 'boolean') {
    return {
      valid: false,
      field: 'is_default',
      message: 'Status rekening utama (is_default) harus berupa boolean jika disediakan.',
    };
  }

  if (!isValidOptionalString(b.branch)) {

    return { valid: false, field: 'branch', message: 'Nama cabang harus berupa teks jika disediakan.' };
  }

  return { valid: true };
}

/**
 * Checks if at least one editable field is present for bank account update.
 */
export function hasEditableBankFields(input: unknown): boolean {
  if (!input || typeof input !== 'object') return false;
  const b = input as UpdateBankAccountValidationInput;
  return (
    b.bank_name !== undefined ||
    b.account_number !== undefined ||
    b.account_holder_name !== undefined ||
    b.branch !== undefined
  );
}

/**
 * Validates Bank Account update input at application boundary.
 */
export function validateUpdateBankAccountInput(
  input: unknown
): ValidationResult {
  if (!input || typeof input !== 'object') {
    return { valid: false, field: 'bank_name', message: 'Data pembaruan rekening bank tidak valid.' };
  }

  if (!hasEditableBankFields(input)) {
    return {
      valid: false,
      field: 'payload',
      message: 'Setidaknya satu bidang rekening harus disediakan untuk pembaruan.',
    };
  }

  const b = input as UpdateBankAccountValidationInput;

  if (b.bank_name !== undefined && (typeof b.bank_name !== 'string' || !b.bank_name.trim())) {
    return { valid: false, field: 'bank_name', message: 'Nama bank tidak boleh kosong.' };
  }

  if (b.account_number !== undefined && (typeof b.account_number !== 'string' || !b.account_number.trim())) {
    return { valid: false, field: 'account_number', message: 'Nomor rekening tidak boleh kosong.' };
  }

  if (
    b.account_holder_name !== undefined &&
    (typeof b.account_holder_name !== 'string' || !b.account_holder_name.trim())
  ) {
    return { valid: false, field: 'account_holder_name', message: 'Nama pemilik rekening tidak boleh kosong.' };
  }

  if (b.branch !== undefined && !isValidOptionalString(b.branch)) {
    return { valid: false, field: 'branch', message: 'Nama cabang harus berupa teks jika disediakan.' };
  }

  return { valid: true };
}

/**
 * Validates bank account status.
 */
export function isValidBankAccountStatus(status: unknown): status is BankAccountStatus {
  return typeof status === 'string' && VALID_BANK_STATUSES.includes(status as BankAccountStatus);
}
