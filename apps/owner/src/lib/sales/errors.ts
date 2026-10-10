/**
 * @file apps/owner/src/lib/sales/errors.ts
 * @description Typed error models and safe database error mapping for Ruang Digital Sales (Services & Quotations)
 */

import type { CrmError, CrmErrorCode } from '@ruang-digital/types';

export function createSalesError(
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

export function mapDatabaseOrAuthError(error: unknown): CrmError {
  if (!error || typeof error !== 'object') {
    return createSalesError('DATABASE_ERROR', 'Terjadi kesalahan sistem yang tidak diketahui.');
  }

  const err = error as { message?: string; details?: string; code?: string; hint?: string };
  const message = (err.message || '').toLowerCase();
  const code = err.code || '';

  // 1. Cross-workspace / cross-catalog / cross-client integrity trigger violations
  if (message.includes('cross-workspace integrity violation')) {
    return createSalesError(
      'CONFLICT',
      'Pelanggaran integritas workspace: referensi data tidak berada dalam workspace yang sama.'
    );
  }
  if (message.includes('cross-catalog integrity violation')) {
    return createSalesError(
      'CONFLICT',
      'Pelanggaran integritas katalog: paket layanan tidak cocok dengan layanan yang direferensikan.'
    );
  }
  if (message.includes('cross-client integrity violation')) {
    return createSalesError(
      'CONFLICT',
      'Pelanggaran integritas klien: lead yang direferensikan milik klien yang berbeda.'
    );
  }

  // 2. Authentication & Authorization errors
  if (message.includes('unauthenticated session')) {
    return createSalesError(
      'UNAUTHENTICATED',
      'Sesi tidak ditemukan atau telah kedaluwarsa. Silakan login kembali.'
    );
  }
  if (message.includes('unauthorized: caller must be an active owner')) {
    return createSalesError(
      'UNAUTHORIZED',
      'Hanya pemilik bisnis (ACTIVE OWNER) yang memiliki izin untuk melakukan aksi ini.'
    );
  }

  // 3. Commercial Content Immutability & Status rules
  if (message.includes('immutable because status is')) {
    return createSalesError(
      'CONFLICT',
      'Konten komersial penawaran bersifat tetap (immutable) karena status bukan DRAFT. Buat versi baru untuk memperbarui penawaran.'
    );
  }
  if (message.includes('quotation items cannot be modified') || message.includes('must be draft')) {
    return createSalesError(
      'CONFLICT',
      'Item penawaran hanya dapat diubah saat status versi penawaran masih DRAFT.'
    );
  }
  if (message.includes('official quotation number is immutable')) {
    return createSalesError(
      'CONFLICT',
      'Nomor resmi penawaran bersifat permanen dan tidak dapat diubah setelah diterbitkan.'
    );
  }

  // 4. Hard deletion prohibition
  if (message.includes('hard deletion or truncate of')) {
    return createSalesError(
      'CONFLICT',
      'Penghapusan permanen tidak diizinkan. Gunakan fitur pengarsipan.'
    );
  }

  // 5. Unique constraints
  if (code === '23505' || message.includes('unique constraint') || message.includes('already exists')) {
    if (message.includes('quotation_number')) {
      return createSalesError(
        'CONFLICT',
        'Nomor penawaran sudah digunakan di workspace ini.',
        'quotation_number'
      );
    }
    if (message.includes('quotation_versions_unique')) {
      return createSalesError(
        'CONFLICT',
        'Nomor versi penawaran sudah ada.'
      );
    }
    return createSalesError('CONFLICT', 'Data yang dimasukkan konflik dengan data yang sudah ada.');
  }

  // 6. Check constraint violations
  if (code === '23514' || message.includes('check constraint')) {
    if (message.includes('discount_limit') || message.includes('discount_check')) {
      return createSalesError('VALIDATION_ERROR', 'Nilai diskon tidak boleh melebihi subtotal atau total kotor.', 'discount');
    }
    return createSalesError('VALIDATION_ERROR', 'Data tidak memenuhi batasan validasi basis data.');
  }

  // 7. Foreign key violations
  if (code === '23503' || message.includes('foreign key constraint')) {
    return createSalesError(
      'NOT_FOUND',
      'Entitas relasi yang direferensikan tidak ditemukan atau telah dihapus.'
    );
  }

  return createSalesError('DATABASE_ERROR', err.message || 'Operasi basis data gagal dieksekusi.');
}
