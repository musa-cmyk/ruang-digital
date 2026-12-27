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

/**
 * Official issuance boundary. PostgreSQL assigns the number and status atomically,
 * validates active OWNER/workspace, and appends immutable audit evidence.
 * This action must never use a client-side status UPDATE or MAX()+1 number.
 */
export async function issueQuotationVersion(
  versionId: string
): Promise<CrmResult<{ quotation: QuotationRead; version: QuotationVersionRead }>> {
  const supabase = await createServerClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;

  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(versionId)) {
    return { success: false, error: createSalesError('VALIDATION_ERROR', 'ID versi penawaran tidak valid.') };
  }

  const { data, error } = await supabase.rpc('issue_quotation_version', {
    p_version_id: versionId,
  });

  if (error || !data || typeof data !== 'object' || Array.isArray(data)) {
    // Do not send privileged SQL/PLpgSQL exception details into the client UI.
    const message = error?.message?.toLowerCase() ?? '';
    if (message.includes('only draft')) {
      return { success: false, error: createSalesError('CONFLICT', 'Hanya versi DRAFT yang bisa diterbitkan.') };
    }
    if (message.includes('active owner') || message.includes('authentication required')) {
      return { success: false, error: createSalesError('UNAUTHORIZED', 'Akses OWNER aktif diperlukan.') };
    }
    if (message.includes('not found') || message.includes('cross-workspace')) {
      return { success: false, error: createSalesError('NOT_FOUND', 'Versi penawaran tidak ditemukan atau tidak dapat diakses.') };
    }
    // A network failure after commit may produce an error response even if the
    // transaction succeeded. Never claim that the database was left unchanged.
    return { success: false, error: createSalesError('DATABASE_ERROR', 'Status penerbitan belum dapat dikonfirmasi. Segarkan halaman dan periksa nomor/status sebelum mencoba kembali.') };
  }

  const payload = data as unknown as { quotation?: QuotationRead; version?: QuotationVersionRead };
  if (!payload.quotation?.id || !payload.version?.id ||
      payload.version.status !== 'ISSUED' || !payload.quotation.quotation_number) {
    return { success: false, error: createSalesError('DATABASE_ERROR', 'Respons penerbitan tidak lengkap. Segarkan halaman untuk memeriksa status.') };
  }
  return {
    success: true,
    data: { quotation: payload.quotation, version: payload.version },
  };
}

/** Single-workspace list with latest version; avoids N+1 quotation status queries. */
export async function listQuotationSummaries(): Promise<CrmResult<Array<{
  quotation: QuotationRead;
  latestVersion: QuotationVersionRead | null;
}>>> {
  const supabase = await createServerClient();
  const owner = await getAuthorizedWorkspace(supabase);
  if (!owner.success) return owner;

  const quotesResult = await supabase
    .from('quotations')
    .select('*')
    .eq('workspace_id', owner.data.workspaceId)
    .order('created_at', { ascending: false });
  if (quotesResult.error) return { success: false, error: mapDatabaseOrAuthError(quotesResult.error) };

  const quotes = (quotesResult.data ?? []) as QuotationRead[];
  if (!quotes.length) return { success: true, data: [] };
  const versionsResult = await supabase
    .from('quotation_versions')
    .select('*')
    .in('quotation_id', quotes.map((q) => q.id))
    .order('version_number', { ascending: false });
  if (versionsResult.error) return { success: false, error: mapDatabaseOrAuthError(versionsResult.error) };

  const latest = new Map<string, QuotationVersionRead>();
  for (const version of (versionsResult.data ?? []) as QuotationVersionRead[]) {
    if (!latest.has(version.quotation_id)) latest.set(version.quotation_id, version);
  }
  return { success: true, data: quotes.map((quotation) => ({
    quotation,
    latestVersion: latest.get(quotation.id) ?? null,
  })) };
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

/** A practice quotation takes the invoices made from it along. */
export async function markQuotationPractice(quotationId: string, practice: boolean): Promise<CrmResult<{ marked: true }>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;
  const { error } = await supabase.rpc('mark_practice', { p_kind: 'quotation', p_id: quotationId, p_practice: practice });
  if (!error) return { success: true, data: { marked: true } };
  if (/in use by a project/i.test(error.message)) return { success: false, error: createSalesError('CONFLICT', 'Penawaran ini sudah punya proyek, jadi dianggap pekerjaan sungguhan.') };
  if (/real money/i.test(error.message)) return { success: false, error: createSalesError('CONFLICT', 'Invoice dari penawaran ini pernah menerima uang sungguhan, jadi tidak bisa ditandai uji coba.') };
  return { success: false, error: mapDatabaseOrAuthError(error) };
}

/** For practice data and mistakes only. The database refuses once a client agreed, or an invoice or project uses it. */
export async function deleteQuotation(quotationId: string): Promise<CrmResult<{ deleted: true }>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;
  const { error } = await supabase.rpc('delete_quotation', { p_quotation_id: quotationId });
  if (!error) return { success: true, data: { deleted: true } };
  if (/agreed quotation/i.test(error.message)) return { success: false, error: createSalesError('CONFLICT', 'Penawaran ini sudah disetujui klien, jadi tidak bisa dihapus.') };
  if (/quotation in use/i.test(error.message)) return { success: false, error: createSalesError('CONFLICT', 'Penawaran ini sudah dipakai invoice atau proyek. Hapus invoicenya dulu kalau itu juga data uji coba.') };
  return { success: false, error: mapDatabaseOrAuthError(error) };
}
