/** Business access requires a confirmed MFA session in every runtime. */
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
}

export async function hasRequiredOwnerMfa(client: MfaClient): Promise<boolean> {
  try {
    const { data, error } = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    return getOwnerMfaDestination(data, error) === '/dashboard';
  } catch {
    return false;
  }
}
