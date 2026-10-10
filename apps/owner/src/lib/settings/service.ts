/**
 * @file apps/owner/src/lib/settings/service.ts
 * @description Canonical server-side data access layer for Ruang Digital Business Settings
 */

import { createClient as createServerClient } from '../supabase/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  Database,
  BusinessSettingsSnapshot,
  BusinessSettingsResult,
  SaveBusinessProfileInput,
  UpdateWorkspaceBusinessSettingsInput,
  CreateBankAccountInput,
  UpdateBankAccountInput,
  BankAccountRead,
  BusinessProfileRead,
  WorkspaceBusinessSettings,
  AppSettingRead,
} from '@ruang-digital/types';
import {
  validateBusinessProfileInput,
  validateWorkspaceSettingsInput,
  validateCreateBankAccountInput,
  validateUpdateBankAccountInput,
  normalizeCurrency,
} from '@ruang-digital/business';
import { createSettingsError, mapDatabaseOrAuthError, mapMutationError } from './errors';
import { hasRequiredOwnerMfa } from '../supabase/mfa-policy';

interface AuthorizedOwnerWorkspace {
  userId: string;
  workspaceId: string;
}

/**
 * Resolves the authenticated user and confirms active OWNER status.
 * Fails closed if session is absent, role is not OWNER, or status is not ACTIVE.
 * Distinguishes authentication failure, infrastructure database error, and authorization failure.
 */
async function getAuthorizedWorkspace(
  supabase: SupabaseClient<Database>
): Promise<
  | { success: true; data: AuthorizedOwnerWorkspace }
  | { success: false; error: ReturnType<typeof createSettingsError> }
> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      success: false,
      error: createSettingsError(
        'UNAUTHENTICATED',
        'Sesi tidak ditemukan atau telah kedaluwarsa. Silakan login kembali.'
      ),
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('workspace_id, role, status')
    .eq('auth_user_id', user.id)
    .eq('role', 'OWNER')
    .eq('status', 'ACTIVE')
    .maybeSingle();

  if (profileError) {
    return {
      success: false,
      error: mapDatabaseOrAuthError(profileError),
    };
  }

  if (!profile || !profile.workspace_id) {
    return {
      success: false,
      error: createSettingsError(
        'UNAUTHORIZED',
        'Hanya akun Owner yang memiliki akses ke konfigurasi bisnis.'
      ),
    };
  }

  if (!(await hasRequiredOwnerMfa(supabase))) {
    return {
      success: false,
      error: createSettingsError('UNAUTHORIZED', 'Verifikasi autentikasi dua faktor (AAL2) diperlukan.'),
    };
  }

  return {
    success: true,
    data: {
      userId: user.id,
      workspaceId: profile.workspace_id,
    },
  };
}

/**
 * Retrieves the complete typed Business Settings snapshot for the authenticated Owner.
 *
 * Rules:
 * - businessProfile = null during initial setup if not yet configured.
 * - bankAccounts and appSettings return empty arrays [] when no records exist.
 * - Authoritative database values mapped directly without silent fallbacks.
 * - Never injects fake placeholder database records.
 */
export async function getBusinessSettingsSnapshot(
  clientOverride?: SupabaseClient<Database>
): Promise<BusinessSettingsResult<BusinessSettingsSnapshot>> {
  try {
    const supabase = clientOverride ?? (await createServerClient());
    const authResult = await getAuthorizedWorkspace(supabase);

    if (!authResult.success) {
      return authResult;
    }

    const { workspaceId } = authResult.data;

    // 1. Fetch Workspace Operational Defaults
    const { data: workspaceData, error: workspaceError } = await supabase
      .from('workspaces')
      .select('name, currency, timezone, locale')
      .eq('id', workspaceId)
      .single();

    if (workspaceError || !workspaceData) {
      return { success: false, error: mapDatabaseOrAuthError(workspaceError) };
    }

    if (
      !workspaceData.name ||
      !workspaceData.currency ||
      !workspaceData.timezone ||
      !workspaceData.locale
    ) {
      return {
        success: false,
        error: createSettingsError(
          'DATABASE_ERROR',
          'Data konfigurasi workspace tidak valid atau tidak lengkap di database.'
        ),
      };
    }

    // 2. Fetch Business Profile (null if not yet configured)
    const { data: profileData, error: profileError } = await supabase
      .from('business_profiles')
      .select(
        'business_name, legal_name, email, phone, whatsapp_number, address, logo_url, website_url, tax_id'
      )
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (profileError) {
      return { success: false, error: mapDatabaseOrAuthError(profileError) };
    }

    // 3. Fetch Bank Accounts (empty array if none exist)
    const { data: bankAccountsData, error: bankAccountsError } = await supabase
      .from('bank_accounts')
      .select(
        'id, bank_name, account_number, account_holder_name, branch, is_default, status, created_at, updated_at'
      )
      .eq('workspace_id', workspaceId)
      .order('created_at', { ascending: true });

    if (bankAccountsError) {
      return { success: false, error: mapDatabaseOrAuthError(bankAccountsError) };
    }

    // 4. Fetch App Settings (empty array if none exist)
    const { data: appSettingsData, error: appSettingsError } = await supabase
      .from('app_settings')
      .select('id, key, value, description, created_at, updated_at')
      .eq('workspace_id', workspaceId)
      .order('key', { ascending: true });

    if (appSettingsError) {
      return { success: false, error: mapDatabaseOrAuthError(appSettingsError) };
    }

    const businessProfile: BusinessProfileRead | null = profileData
      ? {
          business_name: profileData.business_name,
          legal_name: profileData.legal_name,
          email: profileData.email,
          phone: profileData.phone,
          whatsapp_number: profileData.whatsapp_number,
          address: profileData.address,
          logo_url: profileData.logo_url,
          website_url: profileData.website_url,
          tax_id: profileData.tax_id,
        }
      : null;

    const bankAccounts: BankAccountRead[] = (bankAccountsData ?? []).map((row) => ({
      id: row.id,
      bank_name: row.bank_name,
      account_number: row.account_number,
      account_holder_name: row.account_holder_name,
      branch: row.branch,
      is_default: row.is_default,
      status: row.status === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE',
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    const appSettings: AppSettingRead[] = (appSettingsData ?? []).map((row) => ({
      id: row.id,
      key: row.key,
      value: row.value,
      description: row.description,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));

    const snapshot: BusinessSettingsSnapshot = {
      workspace: {
        name: workspaceData.name,
        currency: workspaceData.currency,
        timezone: workspaceData.timezone,
        locale: workspaceData.locale,
      },
      businessProfile,
      bankAccounts,
      appSettings,
    };

    return { success: true, data: snapshot };
  } catch (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }
}

/**
 * Saves Business Profile details (Upsert semantics at application layer).
 * If profile does not exist: INSERT.
 * If profile exists: UPDATE.
 * Never creates a second profile and never DELETES.
 */
export async function saveBusinessProfile(
  input: SaveBusinessProfileInput,
  clientOverride?: SupabaseClient<Database>
): Promise<BusinessSettingsResult<BusinessProfileRead>> {
  try {
    const validation = validateBusinessProfileInput(input);
    if (!validation.valid) {
      return {
        success: false,
        error: createSettingsError('VALIDATION_ERROR', validation.message, validation.field),
      };
    }

    const supabase = clientOverride ?? (await createServerClient());
    const authResult = await getAuthorizedWorkspace(supabase);

    if (!authResult.success) {
      return authResult;
    }

    const { workspaceId } = authResult.data;

    // Check if business profile exists for this workspace
    const { data: existing, error: checkError } = await supabase
      .from('business_profiles')
      .select('id')
      .eq('workspace_id', workspaceId)
      .maybeSingle();

    if (checkError) {
      return { success: false, error: await mapMutationError(checkError, supabase) };
    }

    const payload = {
      business_name: input.business_name.trim(),
      legal_name: input.legal_name?.trim() || null,
      email: input.email.trim(),
      phone: input.phone.trim(),
      whatsapp_number: input.whatsapp_number?.trim() || null,
      address: input.address.trim(),
      logo_url: input.logo_url?.trim() || null,
      website_url: input.website_url?.trim() || null,
      tax_id: input.tax_id?.trim() || null,
    };

    if (existing) {
      // Update path
      const { data: updated, error: updateError } = await supabase
        .from('business_profiles')
        .update(payload)
        .eq('workspace_id', workspaceId)
        .select(
          'business_name, legal_name, email, phone, whatsapp_number, address, logo_url, website_url, tax_id'
        )
        .single();

      if (updateError || !updated) {
        return { success: false, error: await mapMutationError(updateError, supabase) };
      }

      return {
        success: true,
        data: {
          business_name: updated.business_name,
          legal_name: updated.legal_name,
          email: updated.email,
          phone: updated.phone,
          whatsapp_number: updated.whatsapp_number,
          address: updated.address,
          logo_url: updated.logo_url,
          website_url: updated.website_url,
          tax_id: updated.tax_id,
        },
      };
    } else {
      // Insert path
      const { data: inserted, error: insertError } = await supabase
        .from('business_profiles')
        .insert({
          workspace_id: workspaceId,
          ...payload,
        })
        .select(
          'business_name, legal_name, email, phone, whatsapp_number, address, logo_url, website_url, tax_id'
        )
        .single();

      if (insertError || !inserted) {
        return { success: false, error: await mapMutationError(insertError, supabase) };
      }

      return {
        success: true,
        data: {
          business_name: inserted.business_name,
          legal_name: inserted.legal_name,
          email: inserted.email,
          phone: inserted.phone,
          whatsapp_number: inserted.whatsapp_number,
          address: inserted.address,
          logo_url: inserted.logo_url,
          website_url: inserted.website_url,
          tax_id: inserted.tax_id,
        },
      };
    }
  } catch (error) {
    const supabase = clientOverride ?? (await createServerClient());
    return { success: false, error: await mapMutationError(error, supabase) };
  }
}

/**
 * Updates Workspace operational defaults (name, currency, timezone, locale).
 * Strictly updates only allowed business settings fields.
 * Currency normalized to uppercase 3-letter code.
 */
export async function updateWorkspaceBusinessSettings(
  input: UpdateWorkspaceBusinessSettingsInput,
  clientOverride?: SupabaseClient<Database>
): Promise<BusinessSettingsResult<WorkspaceBusinessSettings>> {
  try {
    const validation = validateWorkspaceSettingsInput(input);
    if (!validation.valid) {
      return {
        success: false,
        error: createSettingsError('VALIDATION_ERROR', validation.message, validation.field),
      };
    }

    const supabase = clientOverride ?? (await createServerClient());
    const authResult = await getAuthorizedWorkspace(supabase);

    if (!authResult.success) {
      return authResult;
    }

    const { workspaceId } = authResult.data;

    const payload = {
      name: input.name.trim(),
      currency: normalizeCurrency(input.currency),
      timezone: input.timezone.trim(),
      locale: input.locale.trim(),
    };

    const { data: updated, error: updateError } = await supabase
      .from('workspaces')
      .update(payload)
      .eq('id', workspaceId)
      .select('name, currency, timezone, locale')
      .single();

    if (updateError || !updated) {
      return { success: false, error: await mapMutationError(updateError, supabase) };
    }

    return {
      success: true,
      data: {
        name: updated.name,
        currency: updated.currency,
        timezone: updated.timezone,
        locale: updated.locale,
      },
    };
  } catch (error) {
    const supabase = clientOverride ?? (await createServerClient());
    return { success: false, error: await mapMutationError(error, supabase) };
  }
}

/**
 * Creates a new Bank Account for the workspace.
 * Relies authoritatively on the database trigger `enforce_bank_account_invariants()`
 * to determine default account designation.
 */
export async function createBankAccount(
  input: CreateBankAccountInput,
  clientOverride?: SupabaseClient<Database>
): Promise<BusinessSettingsResult<BankAccountRead>> {
  try {
    const validation = validateCreateBankAccountInput(input);
    if (!validation.valid) {
      return {
        success: false,
        error: createSettingsError('VALIDATION_ERROR', validation.message, validation.field),
      };
    }

    const supabase = clientOverride ?? (await createServerClient());
    const authResult = await getAuthorizedWorkspace(supabase);

    if (!authResult.success) {
      return authResult;
    }

    const { workspaceId } = authResult.data;

    const payload = {
      workspace_id: workspaceId,
      bank_name: input.bank_name.trim(),
      account_number: input.account_number.trim(),
      account_holder_name: input.account_holder_name.trim(),
      branch: input.branch?.trim() || null,
      is_default: input.is_default ?? false,
      status: 'ACTIVE',

    };

    const { data: created, error: insertError } = await supabase
      .from('bank_accounts')
      .insert(payload)
      .select(
        'id, bank_name, account_number, account_holder_name, branch, is_default, status, created_at, updated_at'
      )
      .single();

    if (insertError || !created) {
      return { success: false, error: await mapMutationError(insertError, supabase) };
    }

    return {
      success: true,
      data: {
        id: created.id,
        bank_name: created.bank_name,
        account_number: created.account_number,
        account_holder_name: created.account_holder_name,
        branch: created.branch,
        is_default: created.is_default,
        status: created.status === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE',
        created_at: created.created_at,
        updated_at: created.updated_at,
      },
    };
  } catch (error) {
    const supabase = clientOverride ?? (await createServerClient());
    return { success: false, error: await mapMutationError(error, supabase) };
  }
}

/**
 * Updates an existing Bank Account.
 * Disallows generic is_default updates (which must flow through setDefaultBankAccount).
 * Rejects empty payloads.
 */
export async function updateBankAccount(
  id: string,
  input: UpdateBankAccountInput,
  clientOverride?: SupabaseClient<Database>
): Promise<BusinessSettingsResult<BankAccountRead>> {
  try {
    if (!id || typeof id !== 'string' || !id.trim()) {
      return {
        success: false,
        error: createSettingsError('VALIDATION_ERROR', 'ID rekening wajib disediakan.', 'id'),
      };
    }

    const validation = validateUpdateBankAccountInput(input);
    if (!validation.valid) {
      return {
        success: false,
        error: createSettingsError('VALIDATION_ERROR', validation.message, validation.field),
      };
    }

    const supabase = clientOverride ?? (await createServerClient());
    const authResult = await getAuthorizedWorkspace(supabase);

    if (!authResult.success) {
      return authResult;
    }

    const { workspaceId } = authResult.data;

    const payload: Database['public']['Tables']['bank_accounts']['Update'] = {};
    if (input.bank_name !== undefined && typeof input.bank_name === 'string') {
      payload.bank_name = input.bank_name.trim();
    }
    if (input.account_number !== undefined && typeof input.account_number === 'string') {
      payload.account_number = input.account_number.trim();
    }
    if (input.account_holder_name !== undefined && typeof input.account_holder_name === 'string') {
      payload.account_holder_name = input.account_holder_name.trim();
    }
    if (input.branch !== undefined) {
      payload.branch = typeof input.branch === 'string' ? input.branch.trim() : null;
    }

    const { data: updated, error: updateError } = await supabase
      .from('bank_accounts')
      .update(payload)
      .eq('id', id.trim())
      .eq('workspace_id', workspaceId)
      .select(
        'id, bank_name, account_number, account_holder_name, branch, is_default, status, created_at, updated_at'
      )
      .single();

    if (updateError || !updated) {
      return { success: false, error: await mapMutationError(updateError, supabase) };
    }

    return {
      success: true,
      data: {
        id: updated.id,
        bank_name: updated.bank_name,
        account_number: updated.account_number,
        account_holder_name: updated.account_holder_name,
        branch: updated.branch,
        is_default: updated.is_default,
        status: updated.status === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE',
        created_at: updated.created_at,
        updated_at: updated.updated_at,
      },
    };
  } catch (error) {
    const supabase = clientOverride ?? (await createServerClient());
    return { success: false, error: await mapMutationError(error, supabase) };
  }
}

/**
 * Archives a Bank Account.
 * Prohibits physical deletion.
 * If account is current default while other active accounts exist,
 * database invariant trigger raises exception which maps to BANK_DEFAULT_INVARIANT.
 */
export async function archiveBankAccount(
  id: string,
  clientOverride?: SupabaseClient<Database>
): Promise<BusinessSettingsResult<{ id: string; status: 'ARCHIVED' }>> {
  try {
    if (!id || typeof id !== 'string' || !id.trim()) {
      return {
        success: false,
        error: createSettingsError('VALIDATION_ERROR', 'ID rekening wajib disediakan.', 'id'),
      };
    }

    const supabase = clientOverride ?? (await createServerClient());
    const authResult = await getAuthorizedWorkspace(supabase);

    if (!authResult.success) {
      return authResult;
    }

    const { workspaceId } = authResult.data;

    const { data: archived, error: archiveError } = await supabase
      .from('bank_accounts')
      .update({
        status: 'ARCHIVED',
        is_default: false,
      })
      .eq('id', id.trim())
      .eq('workspace_id', workspaceId)
      .select('id, status')
      .single();

    if (archiveError || !archived) {
      return { success: false, error: await mapMutationError(archiveError, supabase) };
    }

    return { success: true, data: { id: archived.id, status: 'ARCHIVED' } };
  } catch (error) {
    const supabase = clientOverride ?? (await createServerClient());
    return { success: false, error: await mapMutationError(error, supabase) };
  }
}

/**
 * Designates a Bank Account as the active default for the workspace.
 * Relies on the trusted database trigger to unset the previous default atomically.
 */
export async function setDefaultBankAccount(
  id: string,
  clientOverride?: SupabaseClient<Database>
): Promise<BusinessSettingsResult<BankAccountRead>> {
  try {
    if (!id || typeof id !== 'string' || !id.trim()) {
      return {
        success: false,
        error: createSettingsError('VALIDATION_ERROR', 'ID rekening wajib disediakan.', 'id'),
      };
    }

    const supabase = clientOverride ?? (await createServerClient());
    const authResult = await getAuthorizedWorkspace(supabase);

    if (!authResult.success) {
      return authResult;
    }

    const { workspaceId } = authResult.data;

    const { data: updated, error: updateError } = await supabase
      .from('bank_accounts')
      .update({ is_default: true })
      .eq('id', id.trim())
      .eq('workspace_id', workspaceId)
      .eq('status', 'ACTIVE')
      .select(
        'id, bank_name, account_number, account_holder_name, branch, is_default, status, created_at, updated_at'
      )
      .single();

    if (updateError || !updated) {
      return { success: false, error: await mapMutationError(updateError, supabase) };
    }

    return {
      success: true,
      data: {
        id: updated.id,
        bank_name: updated.bank_name,
        account_number: updated.account_number,
        account_holder_name: updated.account_holder_name,
        branch: updated.branch,
        is_default: updated.is_default,
        status: updated.status === 'ARCHIVED' ? 'ARCHIVED' : 'ACTIVE',
        created_at: updated.created_at,
        updated_at: updated.updated_at,
      },
    };
  } catch (error) {
    const supabase = clientOverride ?? (await createServerClient());
    return { success: false, error: await mapMutationError(error, supabase) };
  }
}
