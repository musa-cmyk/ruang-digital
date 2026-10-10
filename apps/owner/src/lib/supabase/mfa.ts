/**
 * @file apps/owner/src/lib/supabase/mfa.ts
 * @description MFA (TOTP) state interpretation and business logic contracts for Owner app
 */

export interface MfaFactor {
  id: string;
  status: 'verified' | 'unverified';
  factor_type: string;
  friendly_name?: string;
}

export type MfaDisplayStatus = 'Belum diaktifkan' | 'Aktif' | 'Menunggu verifikasi';

export interface EvaluatedMfaState {
  displayStatus: MfaDisplayStatus;
  hasVerifiedTotp: boolean;
  hasUnverifiedTotp: boolean;
  verifiedFactor: MfaFactor | null;
  unverifiedFactor: MfaFactor | null;
}

export interface AalInterpretation {
  currentLevel: 'aal1' | 'aal2';
  nextLevel: 'aal1' | 'aal2';
  isMfaSatisfied: boolean;
  needsMfaUpgrade: boolean;
  summary: string;
}

/**
 * Authoritatively evaluates Supabase TOTP factors list.
 *
 * Rules:
 * - Only factors with factor_type === 'totp' and status === 'verified' count as Active.
 * - An unverified TOTP factor indicates a pending setup attempt.
 * - If no factors exist or no TOTP factors are found, status is 'Belum diaktifkan'.
 */
export function evaluateMfaFactors(factors: MfaFactor[] | null | undefined): EvaluatedMfaState {
  if (!factors || !Array.isArray(factors) || factors.length === 0) {
    return {
      displayStatus: 'Belum diaktifkan',
      hasVerifiedTotp: false,
      hasUnverifiedTotp: false,
      verifiedFactor: null,
      unverifiedFactor: null,
    };
  }

  const totpFactors = factors.filter((f) => f.factor_type === 'totp');
  const verifiedFactor = totpFactors.find((f) => f.status === 'verified') ?? null;
  const unverifiedFactor = totpFactors.find((f) => f.status === 'unverified') ?? null;

  if (verifiedFactor) {
    return {
      displayStatus: 'Aktif',
      hasVerifiedTotp: true,
      hasUnverifiedTotp: Boolean(unverifiedFactor),
      verifiedFactor,
      unverifiedFactor,
    };
  }

  if (unverifiedFactor) {
    return {
      displayStatus: 'Menunggu verifikasi',
      hasVerifiedTotp: false,
      hasUnverifiedTotp: true,
      verifiedFactor: null,
      unverifiedFactor,
    };
  }

  return {
    displayStatus: 'Belum diaktifkan',
    hasVerifiedTotp: false,
    hasUnverifiedTotp: false,
    verifiedFactor: null,
    unverifiedFactor: null,
  };
}

/**
 * Interprets Supabase Authenticator Assurance Level (AAL).
 *
 * - currentLevel = aal1, nextLevel = aal1: Single-factor only; no second factor required
 * - currentLevel = aal1, nextLevel = aal2: Second factor enrolled, current session needs challenge
 * - currentLevel = aal2, nextLevel = aal2: Full MFA verification satisfied for current session
 */
export function interpretAal(
  currentLevel?: string | null,
  nextLevel?: string | null
): AalInterpretation {
  const current = currentLevel === 'aal2' ? 'aal2' : 'aal1';
  const next = nextLevel === 'aal2' ? 'aal2' : 'aal1';

  if (current === 'aal2') {
    return {
      currentLevel: current,
      nextLevel: next,
      isMfaSatisfied: true,
      needsMfaUpgrade: false,
      summary: 'MFA verified for current session (aal2)',
    };
  }

  if (next === 'aal2') {
    return {
      currentLevel: current,
      nextLevel: next,
      isMfaSatisfied: false,
      needsMfaUpgrade: true,
      summary: 'MFA factor enrolled; session requires MFA verification (aal1 -> aal2)',
    };
  }

  return {
    currentLevel: current,
    nextLevel: next,
    isMfaSatisfied: false,
    needsMfaUpgrade: false,
    summary: 'No MFA factor requiring upgrade (aal1)',
  };
}

/**
 * Extracts the single authoritative verified TOTP factor from factors list.
 */
export function getVerifiedTotpFactor(factors: MfaFactor[] | null | undefined): MfaFactor | null {
  if (!factors || !Array.isArray(factors) || factors.length === 0) {
    return null;
  }
  return factors.find((f) => f.factor_type === 'totp' && f.status === 'verified') ?? null;
}

/**
 * Checks whether an authenticated session requires an MFA challenge upgrade.
 * Returns true if the account has an enrolled factor (nextLevel === 'aal2')
 * but current session is only single-factor authenticated (currentLevel !== 'aal2').
 */
export function requiresMfaUpgrade(
  currentLevel?: string | null,
  nextLevel?: string | null
): boolean {
  const current = currentLevel === 'aal2' ? 'aal2' : 'aal1';
  const next = nextLevel === 'aal2' ? 'aal2' : 'aal1';
  return current !== 'aal2' && next === 'aal2';
}

/**
 * Checks whether MFA verification is fully satisfied for the current session.
 */
export function isMfaSatisfied(currentLevel?: string | null): boolean {
  return currentLevel === 'aal2';
}

/**
 * Validates whether enrollment can safely begin.
 * Prevents duplicate enrollment if a verified TOTP factor already exists.
 */
export function canBeginEnrollment(hasVerifiedTotp: boolean, isEnrolling: boolean): boolean {
  if (hasVerifiedTotp) {
    return false;
  }
  if (isEnrolling) {
    return false;
  }
  return true;
}

/**
 * Maps Supabase or network error into safe, generic user-facing Indonesian message.
 * Never leaks raw stack traces, API keys, or TOTP internals.
 */
export function getMfaUserFriendlyErrorMessage(error: unknown): string {
  if (!error) {
    return '';
  }

  const raw = String(error instanceof Error ? error.message : (error as { message?: string })?.message ?? error).toLowerCase();

  if (raw.includes('unauthorized') || raw.includes('jwt') || raw.includes('session')) {
    return 'Sesi tidak valid. Silakan muat ulang halaman atau masuk kembali.';
  }

  if (
    raw.includes('invalid') ||
    raw.includes('expire') ||
    raw.includes('code') ||
    raw.includes('mismatch') ||
    raw.includes('challenge') ||
    raw.includes('verify') ||
    raw.includes('verification') ||
    raw.includes('totp')
  ) {
    return 'Kode autentikasi tidak valid atau sudah kedaluwarsa.';
  }

  return 'Tidak dapat memproses autentikasi dua faktor. Silakan coba lagi.';
}
