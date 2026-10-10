/**
 * @file apps/owner/src/lib/crm/errors.ts
 * @description Typed error models and safe database error mapping for Ruang Digital CRM
 */

import type { CrmError, CrmErrorCode } from '@ruang-digital/types';

export function createCrmError(
  code: CrmErrorCode,
  message: string,
  field?: string
): CrmError {
  return {
    code,
    message,
    ...(field ? { field } : {}),
  };
}

/**
 * Maps PostgreSQL, PostgREST, and Supabase auth/query errors into sanitized,
 * human-readable, typed CrmError instances without leaking internal database schemas.
 */
export function mapDatabaseOrAuthError(error: unknown): CrmError {
  if (!error || typeof error !== 'object') {
    return createCrmError('DATABASE_ERROR', 'Terjadi kesalahan sistem yang tidak diketahui.');
  }

  const err = error as { message?: string; details?: string; code?: string; hint?: string };
  const message = (err.message || '').toLowerCase();
  const code = err.code || '';

  // 1. Cross-workspace / cross-client integrity trigger violations
  if (message.includes('cross-workspace integrity violation')) {
    return createCrmError(
      'CONFLICT',
      'Pelanggaran integritas workspace: referensi data tidak berada dalam workspace yang sama.'
    );
  }
  if (message.includes('cross-client integrity violation')) {
    return createCrmError(
      'CONFLICT',
      'Pelanggaran integritas klien: lead yang direferensikan milik klien yang berbeda.'
    );
  }

  // 2. Authentication & Authorization errors from RPC
  if (message.includes('unauthenticated session')) {
    return createCrmError(
      'UNAUTHENTICATED',
      'Sesi tidak ditemukan atau telah kedaluwarsa. Silakan login kembali.'
    );
  }
  if (message.includes('unauthorized: caller must be an active owner')) {
    return createCrmError(
      'UNAUTHORIZED',
      'Hanya pemilik bisnis (ACTIVE OWNER) yang memiliki izin untuk melakukan aksi ini.'
    );
  }

  // 3. Inbound request state conflict during conversion
  if (message.includes('cannot be converted') || message.includes('inbound request is in state')) {
    return createCrmError(
      'CONFLICT',
      'Inbound request tidak dalam status yang dapat dikonversi (hanya NEW atau REVIEWED).'
    );
  }

  // 4. Not found errors from triggers/RPC
  if (
    message.includes('inbound request not found') ||
    message.includes('referenced lead does not exist') ||
    message.includes('parent client does not exist')
  ) {
    return createCrmError(
      'NOT_FOUND',
      'Data referensi tidak ditemukan dalam workspace ini.'
    );
  }

  // 5. Title validation from RPC
  if (message.includes('title is required')) {
    return createCrmError(
      'VALIDATION_ERROR',
      'Judul lead wajib diisi dan tidak boleh kosong.',
      'title'
    );
  }

  // 6. Retention protection triggers (hard delete prohibited)
  if (message.includes('strictly prohibited') || message.includes('retention-protected')) {
    return createCrmError(
      'CONFLICT',
      'Operasi ini dilarang oleh aturan integritas data dan retensi sistem.'
    );
  }

  // 3. PostgreSQL unique violation (e.g. 1-to-1 inbound request to lead)
  if (code === '23505' || message.includes('unique constraint') || message.includes('duplicate key')) {
    return createCrmError(
      'CONFLICT',
      'Data dengan nilai identik atau referensi yang sama sudah ada dalam sistem.'
    );
  }

  // 4. PostgreSQL foreign key violation
  if (code === '23503' || message.includes('foreign key constraint')) {
    return createCrmError(
      'NOT_FOUND',
      'Referensi data terkait tidak ditemukan dalam database.'
    );
  }

  // 5. Check constraint violation
  if (code === '23514' || message.includes('check constraint')) {
    return createCrmError(
      'VALIDATION_ERROR',
      'Data yang dimasukkan tidak memenuhi kriteria validasi database.'
    );
  }

  // 6. PostgREST 0 rows found when single row expected
  if (code === 'PGRST116' || message.includes('pgrst116') || message.includes('0 rows')) {
    return createCrmError(
      'NOT_FOUND',
      'Data yang diminta tidak ditemukan dalam database.'
    );
  }

  // Default generic sanitized database error
  return createCrmError(
    'DATABASE_ERROR',
    'Gagal memproses data pada database. Silakan coba beberapa saat lagi.'
  );
}
