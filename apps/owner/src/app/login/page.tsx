'use client';

import { useState, useEffect, type FormEvent, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { getOwnerMfaDestination } from '@/lib/supabase/mfa-policy';
import { LanguageButton } from '@ruang-digital/ui/components/language';
import { rememberCookie } from '@/lib/supabase/remember';
import { getOwnerLoginContext } from '@/lib/supabase/owner-context';
import { Input } from '@ruang-digital/ui/components/input';
import { Button } from '@ruang-digital/ui/components/button';
import { Label } from '@ruang-digital/ui/components/label';
import { Logo } from '@ruang-digital/ui/components/logo';

function LoginForm() {
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Check for unauthorized redirect query parameter
  useEffect(() => {
    if (searchParams.get('error') === 'unauthorized') {
      setErrorMessage('Email atau password tidak valid.');
    }
  }, [searchParams]);

  // Check if an authorized active OWNER session is already active
  useEffect(() => {
    if (!isSupabaseConfigured()) return;

    let isMounted = true;
    try {
      const supabase = createClient();
      supabase.auth.getUser().then(async ({ data: { user } }) => {
        if (!isMounted || !user) return;

        const profile = await getOwnerLoginContext(supabase);

        if (isMounted && profile?.role === 'OWNER' && profile?.status === 'ACTIVE') {
          const { data: aalData, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
          if (isMounted) window.location.href = profile.mfa_required ? getOwnerMfaDestination(aalData, aalError) : '/dashboard';
        }
      });
    } catch {
      // Fail closed safely
    }

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setErrorMessage(null);
    setIsLoading(true);

    if (!isSupabaseConfigured()) {
      setIsLoading(false);
      setErrorMessage('Layanan autentikasi belum dikonfigurasi. Hubungi administrator.');
      return;
    }

    try {
      const supabase = createClient();

      document.cookie = rememberCookie(remember, window.location.protocol === 'https:');

      // Step 1: Authenticate credentials with Supabase
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (authError || !authData.user) {
        setIsLoading(false);
        setErrorMessage('Email atau password tidak valid.');
        return;
      }

      // Step 2: Caller-bound OWNER bootstrap, available before MFA enrollment.
      const profile = await getOwnerLoginContext(supabase);

      if (!profile) {
        // Authenticated user is NOT authorized as active OWNER.
        // Immediately terminate the session to prevent unauthorized access.
        await supabase.auth.signOut();
        setIsLoading(false);
        setErrorMessage('Email atau password tidak valid.');
        return;
      }

      // Step 3: Check MFA assurance level
      const { data: aalData, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      setPassword('');
      window.location.href = profile.mfa_required ? getOwnerMfaDestination(aalData, aalError) : '/dashboard';
    } catch {
      setIsLoading(false);
      setErrorMessage('Email atau password tidak valid.');
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center bg-background px-4 py-12">
      <LanguageButton className="absolute right-4 top-4 inline-flex size-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground aria-pressed:bg-accent aria-pressed:text-accent-foreground" />
      <main className="w-full max-w-sm">
        <div className="rounded-lg border border-border bg-surface p-6 shadow-sm sm:p-8">
          {/* Header & Identification */}
          <div className="mb-6 flex flex-col items-center text-center">
            <Logo className="mb-6 h-16 w-auto" />
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              Masuk ke aplikasi kontrol
            </h1>
            <p className="mt-1 text-xs text-muted-foreground">
              Khusus pemilik Ruang Digital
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

          {/* Login Form */}
          <form onSubmit={handleSubmit} aria-label="Form login Owner" className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email" className="text-xs font-medium text-foreground">
                Email
              </Label>
              <Input
                id="login-email"
                type="email"
                name="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
                disabled={isLoading}
                placeholder="owner@ruangdigital.com"
                className="h-10 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password" className="text-xs font-medium text-foreground">
                  Password
                </Label>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  disabled={isLoading}
                  placeholder="••••••••••••"
                  className="h-10 pr-10 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={isLoading}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  className="absolute right-0 top-0 flex h-10 w-10 items-center justify-center text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-r-md disabled:pointer-events-none"
                >
                  {showPassword ? (
                    /* Eye-off icon */
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                      <line x1="2" x2="22" y1="2" y2="22" />
                    </svg>
                  ) : (
                    /* Eye icon */
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <label className="flex cursor-pointer items-start gap-3 text-sm text-foreground">
              <input type="checkbox" name="remember" checked={remember} onChange={(e) => setRemember(e.target.checked)} disabled={isLoading} className="mt-0.5 size-4 shrink-0 accent-accent-text" />
              <span>Ingat perangkat ini<span className="block text-xs text-muted-foreground">Tetap masuk sampai kamu menekan Keluar. Jangan dipakai di komputer bersama.</span></span>
            </label>

            <Button
              type="submit"
              disabled={isLoading}
              className="mt-2 h-10 w-full text-xs font-semibold tracking-wide"
            >
              {isLoading ? 'Memverifikasi...' : 'Masuk'}
            </Button>
          </form>
        </div>

        {/* Footer info */}
        <p className="mt-4 text-center text-xs text-muted-foreground/60">
          Ruang Digital &copy; 2026. Akses terbatas untuk pemilik bisnis.
        </p>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen w-full items-center justify-center bg-background">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-foreground" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
