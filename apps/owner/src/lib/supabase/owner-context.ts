import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@ruang-digital/types';

export interface OwnerLoginContext {
  role: 'OWNER';
  status: 'ACTIVE';
  workspace_id: string;
  /** The owner's own choice in Pengaturan. Anything unclear counts as required. */
  mfa_required: boolean;
}

// Caller-bound, minimal bootstrap. Full profile access remains behind AAL2 RLS.
// Requires the forward owner_mfa_authorization migration; no AAL1 fallback.
export async function getOwnerLoginContext(supabase: SupabaseClient<Database>): Promise<OwnerLoginContext | null> {
  try {
    const { data, error } = await supabase.rpc('get_owner_auth_context');
    if (error || !data || typeof data !== 'object' || Array.isArray(data)) return null;
    if (data.role !== 'OWNER' || data.status !== 'ACTIVE' || typeof data.workspace_id !== 'string' || !data.workspace_id) return null;
    return { role: 'OWNER', status: 'ACTIVE', workspace_id: data.workspace_id, mfa_required: data.mfa_required !== false };
  } catch {
    return null;
  }
}
