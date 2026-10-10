/**
 * @file apps/owner/src/lib/supabase/middleware.ts
 * @description Session refresh and route protection middleware for Ruang Digital Owner application
 */

import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseEnv, isSupabaseConfigured } from '../env';

/**
 * Updates user session and enforces authoritative server-side OWNER route protection.
 *
 * Rules:
 * 1. Unauthenticated requests to private routes -> redirect to /login.
 * 2. Unauthenticated requests to /login -> allowed.
 * 3. Authenticated requests from non-OWNER -> session terminated, redirect to /login?error=unauthorized.
 * 4. Authenticated requests from authorized OWNER to /login or / -> redirect to /dashboard.
 * 5. Authenticated requests from authorized OWNER to private routes -> allowed.
 * 6. Preserves session continuity and avoids redirect loops.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const isLoginPage = pathname === '/login';
  const isMfaPage = pathname === '/mfa';

  let supabaseResponse = NextResponse.next({
    request,
  });

  // If Supabase environment is unconfigured (e.g. static preview export or build phase),
  // pass through safely without crashing static generation.
  if (!isSupabaseConfigured()) {
    return supabaseResponse;
  }

  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Authoritatively validate token with Supabase Auth server
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Case 1: Unauthenticated user
  if (!user) {
    if (!isLoginPage) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = '/login';
      const redirectResponse = NextResponse.redirect(redirectUrl);
      supabaseResponse.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
      });
      return redirectResponse;
    }
    return supabaseResponse;
  }

  // Case 2: Authenticated user — verify authoritative OWNER profile in database
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('role, status')
    .eq('auth_user_id', user.id)
    .eq('role', 'OWNER')
    .eq('status', 'ACTIVE')
    .maybeSingle();

  const isOwner = Boolean(profile && profile.role === 'OWNER' && profile.status === 'ACTIVE');

  // Case 2A: Authenticated user is NOT authorized OWNER
  if (!isOwner) {
    await supabase.auth.signOut();
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/login';
    redirectUrl.searchParams.set('error', 'unauthorized');
    const redirectResponse = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
    });
    return redirectResponse;
  }

  // Case 2B: Authorized active OWNER — evaluate Authenticator Assurance Level (AAL)
  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const currentLevel = aalData?.currentLevel ?? 'aal1';
  const nextLevel = aalData?.nextLevel ?? 'aal1';
  const requiresMfaUpgrade = currentLevel !== 'aal2' && nextLevel === 'aal2';

  // Subcase 2B-1: MFA upgrade required (aal1 -> aal2)
  if (requiresMfaUpgrade) {
    if (isMfaPage) {
      // Allowed on dedicated MFA challenge page
      return supabaseResponse;
    }
    // Any other route (/login, /, /dashboard, /settings, /crm/*, etc.) redirects to /mfa
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/mfa';
    redirectUrl.search = '';
    const redirectResponse = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
    });
    return redirectResponse;
  }

  // Subcase 2B-2: MFA satisfied (aal2) or single-factor account without enrolled factor (aal1 -> aal1)
  // If attempting to visit /mfa when MFA is already satisfied or not enrolled, redirect to /dashboard
  if (isMfaPage) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/dashboard';
    const redirectResponse = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
    });
    return redirectResponse;
  }

  // If visiting /login or root / when session is satisfied, redirect to /dashboard
  if (isLoginPage || pathname === '/') {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/dashboard';
    const redirectResponse = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
    });
    return redirectResponse;
  }

  // Case 2C: Authorized active OWNER accessing protected routes
  return supabaseResponse;
}
