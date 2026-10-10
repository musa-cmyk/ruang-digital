import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  evaluateMfaFactors,
  interpretAal,
  canBeginEnrollment,
  getMfaUserFriendlyErrorMessage,
  getVerifiedTotpFactor,
  requiresMfaUpgrade,
  isMfaSatisfied,
  type MfaFactor,
} from '../mfa';

describe('MFA (TOTP) Factor Evaluation', () => {
  it('detects no factor state as "Belum diaktifkan"', () => {
    const emptyState = evaluateMfaFactors([]);
    assert.strictEqual(emptyState.displayStatus, 'Belum diaktifkan');
    assert.strictEqual(emptyState.hasVerifiedTotp, false);
    assert.strictEqual(emptyState.hasUnverifiedTotp, false);
    assert.strictEqual(emptyState.verifiedFactor, null);

    const nullState = evaluateMfaFactors(null);
    assert.strictEqual(nullState.displayStatus, 'Belum diaktifkan');
  });

  it('detects unverified factor as "Menunggu verifikasi"', () => {
    const unverifiedFactors: MfaFactor[] = [
      {
        id: 'factor-1',
        factor_type: 'totp',
        status: 'unverified',
        friendly_name: 'Test Authenticator',
      },
    ];

    const state = evaluateMfaFactors(unverifiedFactors);
    assert.strictEqual(state.displayStatus, 'Menunggu verifikasi');
    assert.strictEqual(state.hasVerifiedTotp, false);
    assert.strictEqual(state.hasUnverifiedTotp, true);
    assert.strictEqual(state.unverifiedFactor?.id, 'factor-1');
  });

  it('detects verified TOTP factor as "Aktif"', () => {
    const verifiedFactors: MfaFactor[] = [
      {
        id: 'factor-verified-1',
        factor_type: 'totp',
        status: 'verified',
        friendly_name: 'Owner Authenticator',
      },
    ];

    const state = evaluateMfaFactors(verifiedFactors);
    assert.strictEqual(state.displayStatus, 'Aktif');
    assert.strictEqual(state.hasVerifiedTotp, true);
    assert.strictEqual(state.verifiedFactor?.id, 'factor-verified-1');
  });

  it('prioritizes verified TOTP even if an abandoned unverified factor exists', () => {
    const mixedFactors: MfaFactor[] = [
      {
        id: 'factor-unverified',
        factor_type: 'totp',
        status: 'unverified',
      },
      {
        id: 'factor-verified',
        factor_type: 'totp',
        status: 'verified',
      },
    ];

    const state = evaluateMfaFactors(mixedFactors);
    assert.strictEqual(state.displayStatus, 'Aktif');
    assert.strictEqual(state.hasVerifiedTotp, true);
    assert.strictEqual(state.verifiedFactor?.id, 'factor-verified');
  });

  it('ignores non-TOTP factors when evaluating TOTP status', () => {
    const smsFactors: MfaFactor[] = [
      {
        id: 'factor-sms',
        factor_type: 'phone',
        status: 'verified',
      },
    ];

    const state = evaluateMfaFactors(smsFactors);
    assert.strictEqual(state.displayStatus, 'Belum diaktifkan');
    assert.strictEqual(state.hasVerifiedTotp, false);
  });
});

describe('MFA Duplicate Enrollment Prevention', () => {
  it('blocks enrollment when verified TOTP already exists', () => {
    const canEnroll = canBeginEnrollment(true, false);
    assert.strictEqual(canEnroll, false);
  });

  it('blocks duplicate enrollment when already in enrollment process', () => {
    const canEnroll = canBeginEnrollment(false, true);
    assert.strictEqual(canEnroll, false);
  });

  it('allows enrollment when no verified TOTP exists and not currently enrolling', () => {
    const canEnroll = canBeginEnrollment(false, false);
    assert.strictEqual(canEnroll, true);
  });
});

describe('AAL (Authenticator Assurance Level) Interpretation', () => {
  it('interprets aal1 -> aal1 as single-factor session without upgrade required', () => {
    const aal = interpretAal('aal1', 'aal1');
    assert.strictEqual(aal.currentLevel, 'aal1');
    assert.strictEqual(aal.nextLevel, 'aal1');
    assert.strictEqual(aal.isMfaSatisfied, false);
    assert.strictEqual(aal.needsMfaUpgrade, false);
  });

  it('interprets aal1 -> aal2 as factor enrolled but requiring session challenge', () => {
    const aal = interpretAal('aal1', 'aal2');
    assert.strictEqual(aal.currentLevel, 'aal1');
    assert.strictEqual(aal.nextLevel, 'aal2');
    assert.strictEqual(aal.isMfaSatisfied, false);
    assert.strictEqual(aal.needsMfaUpgrade, true);
  });

  it('interprets aal2 -> aal2 as MFA fully satisfied for current session', () => {
    const aal = interpretAal('aal2', 'aal2');
    assert.strictEqual(aal.currentLevel, 'aal2');
    assert.strictEqual(aal.nextLevel, 'aal2');
    assert.strictEqual(aal.isMfaSatisfied, true);
    assert.strictEqual(aal.needsMfaUpgrade, false);
  });
});

describe('MFA Error Mapping & Secret Protection', () => {
  it('returns generic error on invalid or expired code without leaking internals', () => {
    const err = new Error('Invalid TOTP code provided: mismatch on challenge verify');
    const msg = getMfaUserFriendlyErrorMessage(err);
    assert.strictEqual(msg, 'Kode autentikasi tidak valid atau sudah kedaluwarsa.');
  });

  it('returns safe session message on token / auth expiration', () => {
    const err = new Error('JWT expired / session unauthorized');
    const msg = getMfaUserFriendlyErrorMessage(err);
    assert.strictEqual(msg, 'Sesi tidak valid. Silakan muat ulang halaman atau masuk kembali.');
  });

  it('returns generic fallback on unknown system errors', () => {
    const err = new Error('Database connect timeout 500');
    const msg = getMfaUserFriendlyErrorMessage(err);
    assert.strictEqual(msg, 'Tidak dapat memproses autentikasi dua faktor. Silakan coba lagi.');
  });

  it('maps verify and verification failures to safe code expired/invalid message', () => {
    const err1 = new Error('Verification failed for challenge');
    assert.strictEqual(
      getMfaUserFriendlyErrorMessage(err1),
      'Kode autentikasi tidak valid atau sudah kedaluwarsa.'
    );

    const err2 = { message: 'Invalid TOTP code' };
    assert.strictEqual(
      getMfaUserFriendlyErrorMessage(err2),
      'Kode autentikasi tidak valid atau sudah kedaluwarsa.'
    );
  });
});

describe('Batch 1.3B — Verified TOTP Factor Detection', () => {
  it('identifies verified TOTP factor from list', () => {
    const factors: MfaFactor[] = [
      { id: 'f-1', factor_type: 'phone', status: 'verified' },
      { id: 'f-2', factor_type: 'totp', status: 'verified', friendly_name: 'Owner Authenticator' },
      { id: 'f-3', factor_type: 'totp', status: 'unverified' },
    ];
    const verified = getVerifiedTotpFactor(factors);
    assert.strictEqual(verified?.id, 'f-2');
    assert.strictEqual(verified?.factor_type, 'totp');
    assert.strictEqual(verified?.status, 'verified');
  });

  it('returns null when no verified TOTP factor exists', () => {
    const factors: MfaFactor[] = [
      { id: 'f-1', factor_type: 'phone', status: 'verified' },
      { id: 'f-2', factor_type: 'totp', status: 'unverified' },
    ];
    assert.strictEqual(getVerifiedTotpFactor(factors), null);
    assert.strictEqual(getVerifiedTotpFactor([]), null);
    assert.strictEqual(getVerifiedTotpFactor(null), null);
  });
});

describe('Batch 1.3B — AAL Upgrade & Satisfaction Rules', () => {
  it('requiresMfaUpgrade is true only when currentLevel !== aal2 and nextLevel === aal2', () => {
    assert.strictEqual(requiresMfaUpgrade('aal1', 'aal2'), true);
    assert.strictEqual(requiresMfaUpgrade('aal2', 'aal2'), false);
    assert.strictEqual(requiresMfaUpgrade('aal1', 'aal1'), false);
    assert.strictEqual(requiresMfaUpgrade(null, 'aal2'), true);
    assert.strictEqual(requiresMfaUpgrade(null, null), false);
  });

  it('isMfaSatisfied is true only when currentLevel is aal2', () => {
    assert.strictEqual(isMfaSatisfied('aal2'), true);
    assert.strictEqual(isMfaSatisfied('aal1'), false);
    assert.strictEqual(isMfaSatisfied(null), false);
  });
});

describe('Batch 1.3B — Route & Session Matrix Enforcement Logic', () => {
  function evaluateRouteAccess(params: {
    isAuthenticated: boolean;
    isOwner: boolean;
    currentLevel?: string | null;
    nextLevel?: string | null;
    pathname: string;
  }): { action: 'ALLOW' | 'REDIRECT'; destination?: string } {
    const { isAuthenticated, isOwner, currentLevel, nextLevel, pathname } = params;
    const isLoginPage = pathname === '/login';
    const isMfaPage = pathname === '/mfa';

    if (!isAuthenticated) {
      if (!isLoginPage) {
        return { action: 'REDIRECT', destination: '/login' };
      }
      return { action: 'ALLOW' };
    }

    if (!isOwner) {
      return { action: 'REDIRECT', destination: '/login?error=unauthorized' };
    }

    const mfaPending = requiresMfaUpgrade(currentLevel, nextLevel);

    if (mfaPending) {
      if (isMfaPage) {
        return { action: 'ALLOW' };
      }
      return { action: 'REDIRECT', destination: '/mfa' };
    }

    // MFA satisfied or no factor enrolled
    if (isMfaPage) {
      return { action: 'REDIRECT', destination: '/dashboard' };
    }

    if (isLoginPage || pathname === '/') {
      return { action: 'REDIRECT', destination: '/dashboard' };
    }

    return { action: 'ALLOW' };
  }

  it('unauthenticated /mfa redirects to /login', () => {
    const res = evaluateRouteAccess({
      isAuthenticated: false,
      isOwner: false,
      pathname: '/mfa',
    });
    assert.strictEqual(res.action, 'REDIRECT');
    assert.strictEqual(res.destination, '/login');
  });

  it('authenticated OWNER requiring MFA upgrade (aal1 -> aal2) accessing protected route is redirected to /mfa', () => {
    const routes = ['/dashboard', '/settings', '/crm/clients', '/projects', '/finance', '/reports'];
    for (const route of routes) {
      const res = evaluateRouteAccess({
        isAuthenticated: true,
        isOwner: true,
        currentLevel: 'aal1',
        nextLevel: 'aal2',
        pathname: route,
      });
      assert.strictEqual(res.action, 'REDIRECT');
      assert.strictEqual(res.destination, '/mfa');
    }
  });

  it('authenticated OWNER requiring MFA upgrade (aal1 -> aal2) accessing /mfa is allowed', () => {
    const res = evaluateRouteAccess({
      isAuthenticated: true,
      isOwner: true,
      currentLevel: 'aal1',
      nextLevel: 'aal2',
      pathname: '/mfa',
    });
    assert.strictEqual(res.action, 'ALLOW');
  });

  it('authenticated OWNER requiring MFA upgrade accessing /login is redirected to /mfa', () => {
    const res = evaluateRouteAccess({
      isAuthenticated: true,
      isOwner: true,
      currentLevel: 'aal1',
      nextLevel: 'aal2',
      pathname: '/login',
    });
    assert.strictEqual(res.action, 'REDIRECT');
    assert.strictEqual(res.destination, '/mfa');
  });

  it('authenticated OWNER with MFA satisfied (aal2) accessing /mfa is redirected to /dashboard', () => {
    const res = evaluateRouteAccess({
      isAuthenticated: true,
      isOwner: true,
      currentLevel: 'aal2',
      nextLevel: 'aal2',
      pathname: '/mfa',
    });
    assert.strictEqual(res.action, 'REDIRECT');
    assert.strictEqual(res.destination, '/dashboard');
  });

  it('authenticated OWNER with MFA satisfied (aal2) accessing /login is redirected to /dashboard', () => {
    const res = evaluateRouteAccess({
      isAuthenticated: true,
      isOwner: true,
      currentLevel: 'aal2',
      nextLevel: 'aal2',
      pathname: '/login',
    });
    assert.strictEqual(res.action, 'REDIRECT');
    assert.strictEqual(res.destination, '/dashboard');
  });

  it('authenticated OWNER with MFA satisfied (aal2) accessing /dashboard is allowed', () => {
    const res = evaluateRouteAccess({
      isAuthenticated: true,
      isOwner: true,
      currentLevel: 'aal2',
      nextLevel: 'aal2',
      pathname: '/dashboard',
    });
    assert.strictEqual(res.action, 'ALLOW');
  });

  it('unauthorized authenticated user accessing /mfa is redirected to /login?error=unauthorized', () => {
    const res = evaluateRouteAccess({
      isAuthenticated: true,
      isOwner: false,
      pathname: '/mfa',
    });
    assert.strictEqual(res.action, 'REDIRECT');
    assert.strictEqual(res.destination, '/login?error=unauthorized');
  });
});
