'use client';

/**
 * @file apps/owner/src/components/settings/MfaEnrollmentSettings.tsx
 * @description OWNER TOTP MFA enrollment and factor status component for Ruang Digital
 */

import * as React from 'react';
import { createClient } from '@/lib/supabase/client';
import { getOwnerMfaDestination } from '@/lib/supabase/mfa-policy';
import {
  evaluateMfaFactors,
  interpretAal,
  canBeginEnrollment,
  getMfaUserFriendlyErrorMessage,
  type MfaFactor,
  type EvaluatedMfaState,
  type AalInterpretation,
} from '@/lib/supabase/mfa';
import { Badge } from '@ruang-digital/ui/components/badge';
import { Button } from '@ruang-digital/ui/components/button';
import { Input } from '@ruang-digital/ui/components/input';
import { Label } from '@ruang-digital/ui/components/label';

interface EnrollmentSession {
  factorId: string;
  qrCode: string;
  secret: string;
}

export function MfaEnrollmentSettings({ restricted = false }: { restricted?: boolean }) {
  const [factorsState, setFactorsState] = React.useState<EvaluatedMfaState>({
    displayStatus: 'Belum diaktifkan',
    hasVerifiedTotp: false,
    hasUnverifiedTotp: false,
    verifiedFactor: null,
    unverifiedFactor: null,
  });
  const [aalState, setAalState] = React.useState<AalInterpretation | null>(null);

  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [isEnrolling, setIsEnrolling] = React.useState<boolean>(false);
  const [isVerifying, setIsVerifying] = React.useState<boolean>(false);
  const [enrollmentSession, setEnrollmentSession] = React.useState<EnrollmentSession | null>(null);
  const [showManualKey, setShowManualKey] = React.useState<boolean>(false);
  const [copiedKey, setCopiedKey] = React.useState<boolean>(false);

  const [verificationCode, setVerificationCode] = React.useState<string>('');
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const refreshMfaState = React.useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const supabase = createClient();

      const [factorsResult, aalResult] = await Promise.all([
        supabase.auth.mfa.listFactors(),
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
      ]);

      if (factorsResult.error) {
        setErrorMessage(getMfaUserFriendlyErrorMessage(factorsResult.error));
      } else {
        const allFactors = (factorsResult.data?.all ?? []) as MfaFactor[];
        const evaluated = evaluateMfaFactors(allFactors);
        setFactorsState(evaluated);
      }

      if (aalResult.error || !aalResult.data) {
        setAalState(null);
        setErrorMessage('Tidak dapat memeriksa tingkat autentikasi. Silakan muat ulang halaman.');
      } else {
        const aal = interpretAal(aalResult.data.currentLevel, aalResult.data.nextLevel);
        setAalState(aal);
        if (restricted && !factorsResult.error) {
          const destination = getOwnerMfaDestination(aalResult.data, aalResult.error);
          if (destination !== '/mfa/enroll') window.location.href = destination;
        }
      }
    } catch (err) {
      setErrorMessage(getMfaUserFriendlyErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [restricted]);

  React.useEffect(() => {
    refreshMfaState();
  }, [refreshMfaState]);

  const handleStartEnrollment = async () => {
    if (isLoading || errorMessage || !aalState || !canBeginEnrollment(factorsState.hasVerifiedTotp, isEnrolling)) {
      return;
    }

    setIsEnrolling(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    setShowManualKey(false);
    setCopiedKey(false);
    setVerificationCode('');

    try {
      const supabase = createClient();

      // If there is a previous unverified factor, clean it up first
      if (factorsState.unverifiedFactor?.id) {
        try {
          await supabase.auth.mfa.unenroll({ factorId: factorsState.unverifiedFactor.id });
        } catch {
          // Non-fatal cleanup attempt
        }
      }

      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: 'totp',
        friendlyName: 'Ruang Digital Owner Authenticator',
      });

      if (error || !data) {
        setErrorMessage(getMfaUserFriendlyErrorMessage(error));
        setIsEnrolling(false);
        return;
      }

      setEnrollmentSession({
        factorId: data.id,
        qrCode: data.totp.qr_code,
        secret: data.totp.secret,
      });
    } catch (err) {
      setErrorMessage(getMfaUserFriendlyErrorMessage(err));
      setIsEnrolling(false);
    }
  };

  const handleCancelEnrollment = () => {
    setIsEnrolling(false);
    setEnrollmentSession(null);
    setShowManualKey(false);
    setCopiedKey(false);
    setVerificationCode('');
    setErrorMessage(null);
  };

  const handleCopySecret = async () => {
    if (!enrollmentSession?.secret) return;
    try {
      await navigator.clipboard.writeText(enrollmentSession.secret);
      setCopiedKey(true);
      setTimeout(() => setCopiedKey(false), 2000);
    } catch {
      // Fallback if clipboard API restricted
    }
  };

  const handleVerify = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!enrollmentSession?.factorId) {
      return;
    }

    const cleanCode = verificationCode.trim().replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanCode)) {
      setErrorMessage('Kode autentikasi harus terdiri dari 6 digit.');
      return;
    }

    setIsVerifying(true);
    setErrorMessage(null);

    try {
      const supabase = createClient();

      // 1. Create challenge
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId: enrollmentSession.factorId,
      });

      if (challengeError || !challengeData) {
        setErrorMessage(getMfaUserFriendlyErrorMessage(challengeError));
        setIsVerifying(false);
        return;
      }

      // 2. Verify challenge with code
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: enrollmentSession.factorId,
        challengeId: challengeData.id,
        code: cleanCode,
      });

      if (verifyError) {
        setErrorMessage(getMfaUserFriendlyErrorMessage(verifyError));
        setIsVerifying(false);
        return;
      }

      // Confirm the upgraded session before reporting success or granting access.
      const { data: confirmedAal, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (getOwnerMfaDestination(confirmedAal, aalError) !== '/dashboard') {
        setEnrollmentSession(null);
        setVerificationCode('');
        setIsEnrolling(false);
        setErrorMessage('Sesi AAL2 belum terkonfirmasi. Silakan muat ulang halaman.');
        return;
      }

      // 3. Clear temporary secret from in-memory state
      setEnrollmentSession(null);
      setIsEnrolling(false);
      setVerificationCode('');
      setSuccessMessage('Autentikasi dua faktor berhasil diaktifkan.');

      // 4. Refresh factors and assurance level
      await refreshMfaState();
    } catch (err) {
      setErrorMessage(getMfaUserFriendlyErrorMessage(err));
    } finally {
      setIsVerifying(false);
    }
  };

  // Convert SVG string to data URI if required
  const qrImageSource = React.useMemo(() => {
    if (!enrollmentSession?.qrCode) return '';
    const raw = enrollmentSession.qrCode;
    if (raw.startsWith('data:image/') || raw.startsWith('http')) {
      return raw;
    }
    if (raw.startsWith('<svg')) {
      return `data:image/svg+xml;utf-8,${encodeURIComponent(raw)}`;
    }
    return raw;
  }, [enrollmentSession?.qrCode]);

  return (
    <div className="space-y-6">
      {/* Status Card */}
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-medium text-foreground">Autentikasi Dua Faktor (TOTP)</h3>
            <Badge
              variant={
                factorsState.displayStatus === 'Aktif'
                  ? 'default'
                  : factorsState.displayStatus === 'Menunggu verifikasi'
                    ? 'secondary'
                    : 'outline'
              }
              data-testid="mfa-status-badge"
            >
              {isLoading ? 'Memeriksa...' : factorsState.displayStatus}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {factorsState.hasVerifiedTotp
              ? 'Akun Owner dilindungi dengan TOTP authenticator (AAL2). Setiap login baru mewajibkan verifikasi kode 6 digit.'
              : 'Tambahkan lapisan keamanan ekstra dengan memverifikasi kode 6 digit dari aplikasi authenticator saat masuk.'}
          </p>
        </div>

        {!factorsState.hasVerifiedTotp && !isEnrolling && (
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={handleStartEnrollment}
            disabled={isLoading || isEnrolling || Boolean(errorMessage) || !aalState}
            data-testid="start-mfa-enrollment-btn"
          >
            Aktifkan Autentikasi Dua Faktor
          </Button>
        )}
      </div>

      {/* Success Notification */}
      {successMessage && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-lg border border-primary/40 bg-primary/10 p-4 text-xs font-medium text-foreground"
          data-testid="mfa-success-alert"
        >
          {successMessage}
        </div>
      )}

      {/* Error Notification */}
      {errorMessage && (
        <div
          role="alert"
          aria-live="polite"
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-xs font-medium text-destructive"
          data-testid="mfa-error-alert"
        >
          {errorMessage}
        </div>
      )}

      {/* Active Factor Information */}
      {factorsState.hasVerifiedTotp && (
        <div className="rounded-lg border border-border/60 bg-muted/40 p-4 text-xs text-muted-foreground space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-medium text-foreground">Metode Terdaftar:</span>
            <span>Aplikasi Authenticator (TOTP)</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium text-foreground">Tingkat Jaminan (AAL):</span>
            <span className="font-mono">{aalState?.currentLevel?.toUpperCase() ?? 'Belum terkonfirmasi'}</span>
          </div>
          <p className="text-[11px] pt-1 text-muted-foreground">
            Autentikasi dua faktor aktif. Sesuai kebijakan keamanan, penghapusan faktor memerlukan otorisasi bertingkat.
          </p>
        </div>
      )}

      {/* Active Enrollment Stepper Card */}
      {isEnrolling && enrollmentSession && (
        <div
          className="rounded-lg border border-border bg-card p-5 space-y-6"
          data-testid="mfa-enrollment-panel"
        >
          <div className="border-b border-border pb-3">
            <h4 className="text-sm font-semibold text-foreground">Penyiapan Authenticator Baru</h4>
            <p className="text-xs text-muted-foreground">
              Ikuti dua langkah di bawah ini untuk menghubungkan aplikasi authenticator Anda.
            </p>
          </div>

          {/* Step 1: QR Code Scan */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-foreground">
              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground font-mono text-[11px]">
                1
              </span>
              <span>Pindai Kode QR</span>
            </div>
            <p className="text-xs text-muted-foreground pl-7">
              Buka aplikasi authenticator (Google Authenticator, Microsoft Authenticator, 1Password, atau Bitwarden) dan pindai kode di bawah:
            </p>

            <div className="flex flex-col items-center justify-center gap-3 pt-2 pl-7 sm:items-start">
              {qrImageSource ? (
                <div className="rounded-lg border border-border bg-white p-3 shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={qrImageSource}
                    alt="QR Code Autentikasi Dua Faktor"
                    className="size-48 object-contain"
                    data-testid="mfa-qr-code"
                  />
                </div>
              ) : (
                <div className="flex size-48 items-center justify-center rounded-lg border border-border bg-muted text-xs text-muted-foreground">
                  Memuat QR Code...
                </div>
              )}

              {/* Manual Setup Fallback */}
              <div className="w-full max-w-sm space-y-2">
                <button
                  type="button"
                  onClick={() => setShowManualKey((prev) => !prev)}
                  className="text-xs font-medium text-primary hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary rounded"
                >
                  {showManualKey ? 'Sembunyikan kode penyiapan manual' : 'Tidak dapat memindai? Tampilkan kode manual'}
                </button>

                {showManualKey && enrollmentSession.secret && (
                  <div className="rounded border border-border bg-muted/50 p-2.5 space-y-2">
                    <Label className="text-[11px] text-muted-foreground">
                      Kunci Rahasia Penyiapan Manual
                    </Label>
                    <div className="flex items-center gap-2">
                      <code className="block flex-1 break-all rounded bg-background px-2 py-1 font-mono text-xs text-foreground">
                        {enrollmentSession.secret}
                      </code>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCopySecret}
                        className="text-xs shrink-0"
                      >
                        {copiedKey ? 'Disalin' : 'Salin'}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Step 2: Verification Code Form */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-2 text-xs font-medium text-foreground">
              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground font-mono text-[11px]">
                2
              </span>
              <span>Masukkan Kode 6 Digit</span>
            </div>
            <p className="text-xs text-muted-foreground pl-7">
              Masukkan kode verifikasi yang muncul pada aplikasi authenticator Anda untuk menyelesaikan penyiapan:
            </p>

            <form onSubmit={handleVerify} className="pl-7 max-w-sm space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="mfa-verify-code" className="text-xs">
                  Kode Verifikasi (6 digit)
                </Label>
                <Input
                  id="mfa-verify-code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  autoComplete="one-time-code"
                  required
                  placeholder="000000"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  className="font-mono tracking-widest text-center text-lg"
                  disabled={isVerifying}
                  data-testid="mfa-verification-input"
                />
              </div>

              <div className="flex items-center gap-3 pt-1">
                <Button
                  type="submit"
                  variant="default"
                  size="sm"
                  disabled={isVerifying || verificationCode.trim().length !== 6}
                  data-testid="verify-mfa-btn"
                >
                  {isVerifying ? 'Memverifikasi...' : 'Verifikasi & Aktifkan'}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleCancelEnrollment}
                  disabled={isVerifying}
                >
                  Batal
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
