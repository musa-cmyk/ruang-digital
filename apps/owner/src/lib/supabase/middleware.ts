/**
 * @file apps/owner/src/lib/supabase/middleware.ts
 * @description Session refresh and route protection middleware for Ruang Digital Owner application
 */

import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseEnv, isSupabaseConfigured } from '../env';
import { getOwnerMfaDestination } from './mfa-policy';
import { getOwnerLoginContext } from './owner-context';
import type { Database } from '@ruang-digital/types';
import { REMEMBER_COOKIE, authCookieOptions, isRemembered } from './remember';

/**
 * Updates user session and enforces authoritative server-side OWNER route protection.
 *
 * Rules:
 * 1. Unauthenticated requests to private routes -> redirect to /login.
 * 2. Unauthenticated requests to /login -> allowed.
 * 3. Authenticated requests from non-OWNER -> session terminated, redirect to /login?error=unauthorized.
 * 4. AAL1 OWNER sessions can access only their dedicated challenge/enrollment route.
 * 5. Private routes require an active OWNER and confirmed AAL2, unless the owner switched the sign-in code off.
 * 6. Preserves session continuity and avoids redirect loops.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const isLoginPage = pathname === '/login';
  const isMfaPage = pathname === '/mfa';
  const isEnrollmentPage = pathname === '/mfa/enroll';

  let supabaseResponse = NextResponse.next({
    request,
  });

  function redirectTo(destination: string): NextResponse {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = destination;
    redirectUrl.search = '';
    const response = NextResponse.redirect(redirectUrl);
    supabaseResponse.cookies.getAll().forEach((cookie) => {
      response.cookies.set(cookie.name, cookie.value, cookie);
    });
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  }

  if (!isSupabaseConfigured()) {
    return isLoginPage ? supabaseResponse : redirectTo('/login');
  }

  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        const remembered = isRemembered(request.cookies.getAll().find(({ name }) => name === REMEMBER_COOKIE)?.value);
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, authCookieOptions(options, remembered))
        );
      },
    },
  });

  // Authoritatively validate token with Supabase Auth server
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  // Case 1: Unauthenticated user
  if (userError || !user) {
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
  const owner = await getOwnerLoginContext(supabase);

  // Case 2A: Authenticated user is NOT authorized OWNER
  if (!owner) {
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
  const { data: aalData, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const destination = getOwnerMfaDestination(aalData, aalError);
  // Without the sign-in code the challenge page stays reachable: changing a bank account still needs a code.
  if (!owner.mfa_required && isMfaPage && destination === '/mfa') return supabaseResponse;
  if (owner.mfa_required && destination !== '/dashboard') {
    // Exact allowlist: /settings and nested business/API routes remain protected.
    return pathname === destination ? supabaseResponse : redirectTo(destination);
  }

  if (isLoginPage || isMfaPage || isEnrollmentPage || pathname === '/') {
    return redirectTo('/dashboard');
  }

  // Case 2C: Authorized active OWNER accessing protected routes
  return supabaseResponse;
}
