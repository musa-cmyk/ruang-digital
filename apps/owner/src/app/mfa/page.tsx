'use client';

/**
 * @file apps/owner/src/app/mfa/page.tsx
 * @description Dedicated Owner MFA/TOTP login challenge route for Ruang Digital
 */

import { useState, useEffect, type FormEvent, Suspense } from 'react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { getOwnerMfaDestination } from '@/lib/supabase/mfa-policy';
import {
  getVerifiedTotpFactor,
  getMfaUserFriendlyErrorMessage,
  type MfaFactor,
} from '@/lib/supabase/mfa';
import { Input } from '@ruang-digital/ui/components/input';
import { Button } from '@ruang-digital/ui/components/button';
import { Label } from '@ruang-digital/ui/components/label';
import { Badge } from '@ruang-digital/ui/components/badge';

function MfaChallengeForm() {
  const [code, setCode] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSigningOut, setIsSigningOut] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [verifiedFactorId, setVerifiedFactorId] = useState<string | null>(null);

  // Initial check: verify user session and load verified TOTP factor
  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    let isMounted = true;
    const supabase = createClient();

    async function checkSessionAndFactor() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!isMounted) return;

        if (!user) {
          window.location.href = '/login';
          return;
        }

        // Check current assurance level
        const { data: aalData, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (!isMounted) return;
        if (aalError || !aalData) {
          setErrorMessage('Tidak dapat memeriksa tingkat autentikasi. Silakan muat ulang halaman.');
          return;
        }
        const destination = getOwnerMfaDestination(aalData);
        if (destination !== '/mfa') {
          window.location.href = destination;
          return;
        }

        // Load authoritative factors
        const { data: factorsData, error: factorsError } = await supabase.auth.mfa.listFactors();
        if (!isMounted) return;

        if (factorsError || !factorsData) {
          setErrorMessage('Tidak dapat memuat faktor autentikasi. Silakan coba lagi.');
          return;
        }

        const factor = getVerifiedTotpFactor((factorsData.all ?? []) as MfaFactor[]);
        if (!factor) {
          window.location.href = '/mfa/enroll';
          return;
        }

        setVerifiedFactorId(factor.id);
      } catch {
        if (isMounted) {
          setErrorMessage('Terjadi kesalahan saat memeriksa sesi autentikasi.');
        }
      }
    }

    checkSessionAndFactor();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    if (isLoading || isSigningOut) return;

    const cleanCode = code.trim().replace(/\s+/g, '');
    if (!/^\d{6}$/.test(cleanCode)) {
      setErrorMessage('Kode autentikasi harus terdiri dari 6 digit.');
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);

    try {
      const supabase = createClient();

      let targetFactorId = verifiedFactorId;

      // If factorId not cached in state, fetch directly
      if (!targetFactorId) {
        const { data: factorsData, error: factorsError } = await supabase.auth.mfa.listFactors();
        if (factorsError || !factorsData) {
          setIsLoading(false);
          setErrorMessage('Tidak dapat memuat faktor autentikasi. Silakan coba lagi.');
          return;
        }

        const factor = getVerifiedTotpFactor((factorsData.all ?? []) as MfaFactor[]);
        if (!factor) {
          setIsLoading(false);
          setErrorMessage('Tidak ada faktor autentikasi terverifikasi yang ditemukan.');
          return;
        }

        targetFactorId = factor.id;
        setVerifiedFactorId(factor.id);
      }

      // Step 1: Create MFA challenge
      const { data: challengeData, error: challengeError } = await supabase.auth.mfa.challenge({
        factorId: targetFactorId,
      });

      if (challengeError || !challengeData) {
        setIsLoading(false);
        setErrorMessage(getMfaUserFriendlyErrorMessage(challengeError));
        return;
      }

      // Step 2: Verify code against the challenge
      const { error: verifyError } = await supabase.auth.mfa.verify({
        factorId: targetFactorId,
        challengeId: challengeData.id,
        code: cleanCode,
      });

      if (verifyError) {
        setIsLoading(false);
        // Do not destroy password session on wrong code; allow retry
        setCode('');
        setErrorMessage(getMfaUserFriendlyErrorMessage(verifyError));
        return;
      }

      // Step 3: Authoritatively confirm AAL upgrade to aal2
      setCode('');
      const { data: aalData, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (getOwnerMfaDestination(aalData, aalError) === '/dashboard') {
        window.location.href = '/dashboard';
      } else {
        setIsLoading(false);
        setErrorMessage('Sesi AAL2 belum terkonfirmasi. Silakan muat ulang halaman untuk mencoba kembali.');
      }
    } catch (err) {
      setIsLoading(false);
      setErrorMessage(getMfaUserFriendlyErrorMessage(err));
    }
  };

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // Non-fatal cleanup
    } finally {
      window.location.href = '/login';
    }
  };

  return (
    <div className="flex min-h-screen w-full flex-col items-center justify-center bg-background px-4 py-12">
      <main className="w-full max-w-sm">
        <div className="rounded-lg border border-border bg-surface p-6 shadow-sm sm:p-8">
          {/* Header */}
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-3 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              <Badge
                variant="outline"
                className="border-border bg-surface-elevated/60 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-muted-foreground"
              >
                MFA VERIFICATION
              </Badge>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Verifikasi Dua Faktor
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Masukkan kode 6 digit dari aplikasi authenticator.
            </p>
          </div>

          {/* Error Message Announcement */}
          {errorMessage && (
            <div
              role="alert"
              aria-live="polite"
              className="mb-5 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-xs text-destructive"
            >
              {errorMessage}
            </div>
          )}

          {/* MFA Verification Form */}
          <form onSubmit={handleVerify} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="totp-code" className="text-xs font-medium text-foreground">
                Kode Autentikasi
              </Label>
              <Input
                id="totp-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
                placeholder="000000"
                required
                disabled={isLoading || isSigningOut}
                className="h-11 text-center font-mono text-lg tracking-widest"
                autoFocus
              />
            </div>

            <div className="pt-2 space-y-2">
              <Button
                type="submit"
                disabled={isLoading || isSigningOut || code.length !== 6}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {isLoading ? 'Memverifikasi...' : 'Verifikasi'}
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={handleSignOut}
                disabled={isLoading || isSigningOut}
                className="w-full border-border text-foreground hover:bg-surface-elevated"
              >
                {isSigningOut ? 'Keluar...' : 'Keluar'}
              </Button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}

export default function MfaChallengePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
        </div>
      }
    >
      <MfaChallengeForm />
    </Suspense>
  );
}
