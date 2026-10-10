/**
 * @file apps/owner/src/lib/supabase/auth.ts
 * @description Server-side authentication and authorization helper contracts for Owner app
 */

import { createClient } from './server';
import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured } from '../env';

export interface OwnerAuthContext {
  user: User;
  isOwner: boolean;
  mfaVerified: boolean;
}

/**
 * Retrieves the currently authenticated Supabase user.
 * Uses trusted `supabase.auth.getUser()` which validates the JWT with the Supabase Auth server,
 * rather than unverified local session data.
 */
export async function getCurrentUser(): Promise<User | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return null;
    }

    return user;
  } catch {
    return null;
  }
}

/**
 * Verifies whether an authenticated user is authorized as the Owner.
 *
 * In accordance with BR-AUTH-001 & BR-AUTH-004, authorization requires verifying
 * the user's role and status against the canonical `user_profiles` database table
 * (`role = 'OWNER'` and `status = 'ACTIVE'`).
 *
 * Fails closed if Supabase is unconfigured, userId is empty, or database lookup fails.
 */
export async function isAuthorizedOwner(userId: string): Promise<boolean> {
  if (!userId || !isSupabaseConfigured()) {
    return false;
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from('user_profiles')
      .select('role, status')
      .eq('auth_user_id', userId)
      .eq('role', 'OWNER')
      .eq('status', 'ACTIVE')
      .maybeSingle();

    if (error || !data) {
      return false;
    }

    return data.role === 'OWNER' && data.status === 'ACTIVE';
  } catch {
    return false;
  }
}

/**
 * Checks whether the user has satisfied MFA requirements.
 * Per BR-AUTH-002:
 * - Production: MFA (AAL2) is mandatory.
 * - Development: MFA can be relaxed.
 *
 * Future enforcement point:
 * This check enters the lifecycle during login post-authentication (Batch 1.2)
 * and in session protection middleware before granting access to protected routes.
 */
export async function isMfaSatisfied(user: User): Promise<boolean> {
  if (!user) return false;

  // Development relaxation per BR-AUTH-002:
  if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') {
    return true;
  }

  // Production check against Authenticator Assurance Level (AAL)
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || !data) return false;

    return data.currentLevel === 'aal2';
  } catch {
    return false;
  }
}

/**
 * Obtains the complete authorized Owner context if authenticated and authorized.
 */
export async function getAuthorizedOwner(): Promise<OwnerAuthContext | null> {
  const user = await getCurrentUser();
  if (!user) {
    return null;
  }

  const isOwner = await isAuthorizedOwner(user.id);
  const mfaVerified = await isMfaSatisfied(user);

  return {
    user,
    isOwner,
    mfaVerified,
  };
}
