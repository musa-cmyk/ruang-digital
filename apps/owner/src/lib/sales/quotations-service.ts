/**
 * @file apps/owner/src/lib/sales/quotations-service.ts
 * @description Canonical server-side data access layer for Ruang Digital Quotations, Versions, and Items
 */

import { createClient as createServerClient } from '../supabase/server';
import type {
  QuotationRead,
  QuotationVersionRead,
  QuotationItemRead,
  CreateQuotationInput,
  CreateQuotationVersionDraftInput,
  UpdateDraftQuotationVersionInput,
  CreateQuotationItemInput,
  UpdateQuotationItemInput,
  CrmResult,
} from '@ruang-digital/types';
import {
  validateCreateQuotationInput,
  validateCreateQuotationVersionDraftInput,
  validateUpdateDraftQuotationVersionInput,
  validateCreateQuotationItemInput,
  validateUpdateQuotationItemInput,
} from '@ruang-digital/business';
import { createSalesError, mapDatabaseOrAuthError } from './errors';
import { getAuthorizedWorkspace } from '../crm/auth';

// =============================================================================
// QUOTATIONS PARENT
// =============================================================================

export async function listQuotations(): Promise<CrmResult<QuotationRead[]>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('quotations')
    .select('*')
    .eq('workspace_id', authRes.data.workspaceId)
    .order('created_at', { ascending: false });

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: (data as QuotationRead[]) || [] };
}

export async function getQuotationById(id: string): Promise<CrmResult<QuotationRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('quotations')
    .select('*')
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .maybeSingle();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  if (!data) {
    return { success: false, error: createSalesError('NOT_FOUND', 'Penawaran tidak ditemukan.') };
  }

  return { success: true, data: data as QuotationRead };
}

export async function createQuotation(
  rawInput: Record<string, unknown>
): Promise<CrmResult<{ quotation: QuotationRead; initialVersion: QuotationVersionRead }>> {
  const validation = validateCreateQuotationInput(rawInput);
  if (!validation.success) return validation;

  const input: CreateQuotationInput = validation.data;
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  // Atomic creation of Quotation parent + initial V1 draft in ONE database transaction
  const { data, error } = await supabase.rpc('create_quotation_draft', {
    p_client_id: input.client_id ?? null,
    p_lead_id: input.lead_id ?? null,
  });

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  const result = data as unknown as {
    quotation: QuotationRead;
    initialVersion: QuotationVersionRead;
  };

  return {
    success: true,
    data: result,
  };
}

// =============================================================================
// QUOTATION VERSIONS
// =============================================================================

export async function getQuotationVersions(
  quotationId: string
): Promise<CrmResult<QuotationVersionRead[]>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  // Verify quotation belongs to workspace
  const quoteCheck = await getQuotationById(quotationId);
  if (!quoteCheck.success) return quoteCheck;

  const { data, error } = await supabase
    .from('quotation_versions')
    .select('*')
    .eq('quotation_id', quotationId)
    .order('version_number', { ascending: false });

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: (data as QuotationVersionRead[]) || [] };
}

export async function getQuotationVersion(
  versionId: string
): Promise<CrmResult<QuotationVersionRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('quotation_versions')
    .select('*')
    .eq('id', versionId)
    .maybeSingle();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  if (!data) {
    return { success: false, error: createSalesError('NOT_FOUND', 'Versi penawaran tidak ditemukan.') };
  }

  return { success: true, data: data as QuotationVersionRead };
}

/**
 * Creates a brand new DRAFT version.
 * If sourceVersionId is provided:
 * - clones commercial fields & items from source
 * - does NOT alter or mutate the source version (immutable/accepted edit rule)
 * - sets new version to DRAFT
 * - uses safe PostgreSQL FOR UPDATE locking to allocate next version_number
 */
export async function createNewQuotationVersion(
  quotationId: string,
  sourceVersionId?: string | null
): Promise<CrmResult<QuotationVersionRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase.rpc('create_quotation_version', {
    p_quotation_id: quotationId,
    p_source_version_id: sourceVersionId || null,
  });

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as unknown as QuotationVersionRead };
}

export async function updateDraftQuotationVersion(
  versionId: string,
  rawInput: Record<string, unknown>
): Promise<CrmResult<QuotationVersionRead>> {
  const validation = validateUpdateDraftQuotationVersionInput(rawInput);
  if (!validation.success) return validation;

  const input: UpdateDraftQuotationVersionInput = validation.data;
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('quotation_versions')
    .update(input)
    .eq('id', versionId)
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as QuotationVersionRead };
}

// =============================================================================
// QUOTATION ITEMS
// =============================================================================

export async function listQuotationItems(
  versionId: string
): Promise<CrmResult<QuotationItemRead[]>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('quotation_items')
    .select('*')
    .eq('quotation_version_id', versionId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: (data as QuotationItemRead[]) || [] };
}

export async function addQuotationItem(
  versionId: string,
  rawInput: Record<string, unknown>
): Promise<CrmResult<QuotationItemRead>> {
  const validation = validateCreateQuotationItemInput(rawInput);
  if (!validation.success) return validation;

  const input: CreateQuotationItemInput = validation.data;
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('quotation_items')
    .insert({
      quotation_version_id: versionId,
      description: input.description,
      quantity: input.quantity ?? 1,
      unit: input.unit ?? 'item',
      unit_price: input.unit_price,
      discount: input.discount ?? 0,
      sort_order: input.sort_order ?? 0,
      service_id: input.service_id ?? null,
      service_package_id: input.service_package_id ?? null,
    })
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as QuotationItemRead };
}

export async function updateQuotationItem(
  itemId: string,
  rawInput: Record<string, unknown>
): Promise<CrmResult<QuotationItemRead>> {
  const validation = validateUpdateQuotationItemInput(rawInput);
  if (!validation.success) return validation;

  const input: UpdateQuotationItemInput = validation.data;
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('quotation_items')
    .update(input)
    .eq('id', itemId)
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as QuotationItemRead };
}

export async function deleteQuotationItem(
  itemId: string
): Promise<CrmResult<{ deleted: true }>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('quotation_items')
    .delete()
    .eq('id', itemId)
    .select('id')
    .maybeSingle();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  if (!data) {
    return {
      success: false,
      error: createSalesError('NOT_FOUND', 'Item penawaran tidak ditemukan.'),
    };
  }

  return { success: true, data: { deleted: true } };
}
