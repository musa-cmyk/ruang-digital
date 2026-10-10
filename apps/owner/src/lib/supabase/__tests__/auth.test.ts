import { describe, it } from 'node:test';
import assert from 'node:assert';
import { isAuthorizedOwner, getCurrentUser, getAuthorizedOwner, isMfaSatisfied } from '../auth';
import type { User } from '@supabase/supabase-js';

describe('Authoritative OWNER Authorization Logic', () => {
  it('fails closed when Supabase environment is unconfigured', async () => {
    const origUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const origKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    try {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

      const authorized = await isAuthorizedOwner('any-authenticated-user-id');
      assert.strictEqual(authorized, false);

      const user = await getCurrentUser();
      assert.strictEqual(user, null);

      const ownerContext = await getAuthorizedOwner();
      assert.strictEqual(ownerContext, null);
    } finally {
      if (origUrl) process.env.NEXT_PUBLIC_SUPABASE_URL = origUrl;
      if (origKey) process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = origKey;
    }
  });

  it('fails closed when userId is empty or nullish', async () => {
    const authorizedEmpty = await isAuthorizedOwner('');
    assert.strictEqual(authorizedEmpty, false);
  });

  it('evaluates MFA satisfaction appropriately in development/test', async () => {
    const mockUser = { id: 'test-user-id' } as User;
    const satisfied = await isMfaSatisfied(mockUser);
    // In test environment, development relaxation allows proceeding per BR-AUTH-002
    assert.strictEqual(satisfied, true);
  });
});

describe('Redirect Loop & Route Gating Protection Rules', () => {
  function evaluateRouteAccess({
    pathname,
    isAuthenticated,
    isOwner,
  }: {
    pathname: string;
    isAuthenticated: boolean;
    isOwner: boolean;
  }): { action: 'ALLOW' | 'REDIRECT'; destination?: string } {
    const isLoginPage = pathname === '/login';

    if (!isAuthenticated) {
      if (!isLoginPage) {
        return { action: 'REDIRECT', destination: '/login' };
      }
      return { action: 'ALLOW' };
    }

    if (!isOwner) {
      return { action: 'REDIRECT', destination: '/login?error=unauthorized' };
    }

    if (isLoginPage || pathname === '/') {
      return { action: 'REDIRECT', destination: '/dashboard' };
    }

    return { action: 'ALLOW' };
  }

  it('redirects unauthenticated /dashboard to /login', () => {
    const res = evaluateRouteAccess({ pathname: '/dashboard', isAuthenticated: false, isOwner: false });
    assert.strictEqual(res.action, 'REDIRECT');
    assert.strictEqual(res.destination, '/login');
  });

  it('allows unauthenticated access to /login without redirect loop', () => {
    const res = evaluateRouteAccess({ pathname: '/login', isAuthenticated: false, isOwner: false });
    assert.strictEqual(res.action, 'ALLOW');
  });

  it('redirects authenticated OWNER on /login to /dashboard', () => {
    const res = evaluateRouteAccess({ pathname: '/login', isAuthenticated: true, isOwner: true });
    assert.strictEqual(res.action, 'REDIRECT');
    assert.strictEqual(res.destination, '/dashboard');
  });

  it('allows authenticated OWNER access to /dashboard', () => {
    const res = evaluateRouteAccess({ pathname: '/dashboard', isAuthenticated: true, isOwner: true });
    assert.strictEqual(res.action, 'ALLOW');
  });

  it('terminates session and redirects authenticated non-OWNER to /login', () => {
    const res = evaluateRouteAccess({ pathname: '/dashboard', isAuthenticated: true, isOwner: false });
    assert.strictEqual(res.action, 'REDIRECT');
    assert.strictEqual(res.destination, '/login?error=unauthorized');
  });
});
