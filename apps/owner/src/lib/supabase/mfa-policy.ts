/** Business access requires a confirmed MFA session, unless the owner switched the sign-in code off in Pengaturan. The database decides the same way. */
export interface OwnerAssuranceLevels {
  currentLevel: string | null;
  nextLevel: string | null;
}

export function getOwnerMfaDestination(
  data: OwnerAssuranceLevels | null,
  error?: unknown
): '/dashboard' | '/mfa' | '/mfa/enroll' {
  if (error || !data) return '/mfa';
  if (data.currentLevel === 'aal2' && data.nextLevel === 'aal2') return '/dashboard';
  if (data.nextLevel === 'aal2') return '/mfa';
  if (data.nextLevel === 'aal1') return '/mfa/enroll';
  return '/mfa';
}

interface MfaClient {
  auth: {
    mfa: {
      getAuthenticatorAssuranceLevel(): PromiseLike<{
        data: OwnerAssuranceLevels | null;
        error: unknown;
      }>;
    };
  };
  rpc(name: 'get_owner_auth_context'): PromiseLike<{ data: unknown; error: unknown }>;
}

export async function hasRequiredOwnerMfa(client: MfaClient): Promise<boolean> {
  try {
    const { data, error } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    if (getOwnerMfaDestination(data, error) === '/dashboard') return true;
    const context = await client.rpc('get_owner_auth_context');
    return !context.error && (context.data as { mfa_required?: unknown } | null)?.mfa_required === false;
  } catch {
    return false;
  }
}
