/**
 * @file apps/owner/src/lib/crm/auth.ts
 * @description Authorization and workspace resolution helper for CRM services
 */

import { cache } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, CrmError } from '@ruang-digital/types';
import { createCrmError, mapDatabaseOrAuthError } from './errors';
import { hasRequiredOwnerMfa } from '../supabase/mfa-policy';

export interface AuthorizedOwnerWorkspace {
  userId: string;
  workspaceId: string;
}

/**
 * Resolves the authenticated user and confirms active OWNER status within their workspace.
 * Fails closed if session is absent, role is not OWNER, or status is not ACTIVE.
 * Checked once per server render; Server Actions always check again.
 */
export const getAuthorizedWorkspace = cache(async (
  supabase: SupabaseClient<Database>
): Promise<
  | { success: true; data: AuthorizedOwnerWorkspace }
  | { success: false; error: CrmError }
> => {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: createCrmError(
        'UNAUTHENTICATED',
        'Sesi tidak ditemukan atau telah kedaluwarsa. Silakan login kembali.'
      ),
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('workspace_id, role, status')
    .eq('auth_user_id', user.id)
    .maybeSingle();

  if (profileError) {
    return {
      success: false,
      error: mapDatabaseOrAuthError(profileError),
    };
  }

  if (!profile || profile.role !== 'OWNER' || profile.status !== 'ACTIVE' || !profile.workspace_id) {
    return {
      success: false,
      error: createCrmError(
        'UNAUTHORIZED',
        'Hanya pemilik bisnis (ACTIVE OWNER) yang memiliki akses ke modul ini.'
      ),
    };
  }

  if (!(await hasRequiredOwnerMfa(supabase))) {
    return {
      success: false,
      error: createCrmError('UNAUTHORIZED', 'Verifikasi autentikasi dua faktor (AAL2) diperlukan.'),
    };
  }

  return {
    success: true,
    data: {
      userId: user.id,
      workspaceId: profile.workspace_id,
    },
  };
});
