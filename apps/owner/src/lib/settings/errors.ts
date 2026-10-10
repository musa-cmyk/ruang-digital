/**
 * @file apps/owner/src/lib/settings/errors.ts
 * @description Typed error mapping and sanitization for Ruang Digital Business Settings
 */

import type { BusinessSettingsError, BusinessSettingsErrorCode, Database } from '@ruang-digital/types';
import type { SupabaseClient } from '@supabase/supabase-js';

/**
 * Creates a strongly typed BusinessSettingsError object.
 */
export function createSettingsError(
  code: BusinessSettingsErrorCode,
  message: string,
  field?: string
): BusinessSettingsError {
  return {
    code,
    message,
    ...(field ? { field } : {}),
  };
}

/**
 * Translates low-level Supabase, PostgREST, or Postgres database errors
 * for read-only or generic context into sanitized, typed BusinessSettingsError instances.
 *
 * Guarantees:
 * - Bank invariant trigger failures map to BANK_DEFAULT_INVARIANT.
 * - 0 secrets, passwords, tokens, OTPs, TOTP secrets, or connection strings are leaked.
 */
export function mapDatabaseOrAuthError(error: unknown): BusinessSettingsError {
  if (!error || typeof error !== 'object') {
    return createSettingsError('DATABASE_ERROR', 'Terjadi kesalahan sistem yang tidak diketahui.');
  }

  const err = error as { message?: string; details?: string; code?: string; hint?: string };
  const message = (err.message || '').toLowerCase();
  const details = (err.details || '').toLowerCase();
  const code = err.code || '';

  // 1. Bank Account Invariant Trigger Violations
  if (
    message.includes('default bank account') ||
    message.includes('active bank accounts exist') ||
    message.includes('cannot archive default') ||
    message.includes('cannot delete default') ||
    message.includes('idx_bank_accounts_single_active_default') ||
    details.includes('idx_bank_accounts_single_active_default')
  ) {
    if (message.includes('cannot archive default')) {
      return createSettingsError(
        'BANK_DEFAULT_INVARIANT',
        'Tidak dapat menonaktifkan rekening utama saat masih ada rekening aktif lainnya. Tetapkan rekening lain sebagai utama terlebih dahulu.'
      );
    }
    return createSettingsError(
      'BANK_DEFAULT_INVARIANT',
      'Pelanggaran aturan rekening bank: Tepat satu rekening aktif harus menjadi rekening utama.'
    );
  }

  // 2. Business Profile Uniqueness Conflict
  if (
    message.includes('uq_business_profiles_workspace') ||
    details.includes('uq_business_profiles_workspace')
  ) {
    return createSettingsError(
      'BUSINESS_PROFILE_CONFLICT',
      'Profil bisnis untuk workspace ini sudah terdaftar.'
    );
  }

  // 3. Permission / Unauthorized
  if (code === '42501' || message.includes('permission denied')) {
    return createSettingsError(
      'UNAUTHORIZED',
      'Anda tidak memiliki wewenang untuk melakukan perubahan ini.'
    );
  }

  // 4. Not Found
  if (code === 'PGRST116' || message.includes('no rows returned')) {
    return createSettingsError('NOT_FOUND', 'Data yang dicari tidak ditemukan.');
  }

  // 5. Generic Sanitized Database Error
  return createSettingsError(
    'DATABASE_ERROR',
    'Gagal memproses data ke database. Silakan coba kembali beberapa saat lagi.'
  );
}

/**
 * Async mutation-error mapping boundary that authoritatively distinguishes
 * MFA_REQUIRED from UNAUTHORIZED by checking the current session's AAL.
 *
 * Rules:
 * - Bank invariant / uniqueness / not-found mapped first.
 * - Explicit database messages genuinely identifying an AAL2 requirement map to MFA_REQUIRED.
 * - For Postgres / RLS policy 42501 denials:
 *     If currentLevel != aal2 -> MFA_REQUIRED
 *     If currentLevel == aal2 -> UNAUTHORIZED
 * - If AAL resolution fails: fails closed to UNAUTHORIZED.
 * - Zero secrets or JWT contents exposed.
 */
export async function mapMutationError(
  error: unknown,
  supabase: SupabaseClient<Database> | SupabaseClient
): Promise<BusinessSettingsError> {
  if (!error || typeof error !== 'object') {
    return createSettingsError('DATABASE_ERROR', 'Terjadi kesalahan sistem yang tidak diketahui.');
  }

  const err = error as { message?: string; details?: string; code?: string; hint?: string };
  const message = (err.message || '').toLowerCase();
  const details = (err.details || '').toLowerCase();
  const code = err.code || '';

  // 1. Bank Account Invariant Trigger Violations
  if (
    message.includes('default bank account') ||
    message.includes('active bank accounts exist') ||
    message.includes('cannot archive default') ||
    message.includes('cannot delete default') ||
    message.includes('idx_bank_accounts_single_active_default') ||
    details.includes('idx_bank_accounts_single_active_default')
  ) {
    if (message.includes('cannot archive default')) {
      return createSettingsError(
        'BANK_DEFAULT_INVARIANT',
        'Tidak dapat menonaktifkan rekening utama saat masih ada rekening aktif lainnya. Tetapkan rekening lain sebagai utama terlebih dahulu.'
      );
    }
    return createSettingsError(
      'BANK_DEFAULT_INVARIANT',
      'Pelanggaran aturan rekening bank: Tepat satu rekening aktif harus menjadi rekening utama.'
    );
  }

  // 2. Business Profile Uniqueness Conflict
  if (
    message.includes('uq_business_profiles_workspace') ||
    details.includes('uq_business_profiles_workspace')
  ) {
    return createSettingsError(
      'BUSINESS_PROFILE_CONFLICT',
      'Profil bisnis untuk workspace ini sudah terdaftar.'
    );
  }

  // 3. Explicit AAL2 policy trigger or message indicator
  if (message.includes('aal2') || message.includes('mfa_restrictive')) {
    return createSettingsError(
      'MFA_REQUIRED',
      'Tindakan ini memerlukan verifikasi keamanan Autentikasi Dua Faktor (AAL2/TOTP).'
    );
  }

  // 4. Postgres RLS Policy Denial (code 42501 / row-level security policy violation)
  const isRlsViolation =
    code === '42501' ||
    message.includes('row-level security') ||
    message.includes('policy') ||
    message.includes('permission denied');

  if (isRlsViolation) {
    try {
      const { data: aalData, error: aalError } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();

      if (!aalError && aalData) {
        if (aalData.currentLevel !== 'aal2') {
          return createSettingsError(
            'MFA_REQUIRED',
            'Tindakan ini memerlukan verifikasi keamanan Autentikasi Dua Faktor (AAL2/TOTP).'
          );
        }
        return createSettingsError(
          'UNAUTHORIZED',
          'Anda tidak memiliki wewenang untuk melakukan perubahan ini.'
        );
      }
    } catch {
      // Fail closed
    }

    return createSettingsError(
      'UNAUTHORIZED',
      'Anda tidak memiliki wewenang untuk melakukan perubahan ini.'
    );
  }

  // 5. Not Found
  if (code === 'PGRST116' || message.includes('no rows returned')) {
    return createSettingsError('NOT_FOUND', 'Data yang dicari tidak ditemukan.');
  }

  // 6. Generic sanitized database error
  return createSettingsError(
    'DATABASE_ERROR',
    'Gagal memproses data ke database. Silakan coba kembali beberapa saat lagi.'
  );
}
