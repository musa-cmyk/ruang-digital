/**
 * @file apps/owner/src/lib/crm/inbox-service.ts
 * @description Canonical server-side data access layer for Ruang Digital Inbound Requests (Inbox domain)
 */

import { createClient as createServerClient } from '../supabase/server';
import type {
  InboundRequestRead,
  InboundRequestStatus,
  LeadRead,
  ConvertInboundToLeadInput,
  CrmResult,
} from '@ruang-digital/types';
import { validateConvertInboundToLeadInput } from '@ruang-digital/business';
import { createCrmError, mapDatabaseOrAuthError } from './errors';
import { getAuthorizedWorkspace } from './auth';

export async function listInboundRequests(options?: {
  status?: InboundRequestStatus;
}): Promise<CrmResult<InboundRequestRead[]>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  let query = supabase
    .from('inbound_requests')
    .select('*')
    .eq('workspace_id', authRes.data.workspaceId)
    .order('created_at', { ascending: false });

  if (options?.status) {
    query = query.eq('status', options.status);
  }

  const { data, error } = await query;
  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: (data as InboundRequestRead[]) || [] };
}

export async function getInboundRequestById(
  id: string
): Promise<CrmResult<InboundRequestRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('inbound_requests')
    .select('*')
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .maybeSingle();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  if (!data) {
    return {
      success: false,
      error: createCrmError('NOT_FOUND', 'Inbound request tidak ditemukan dalam workspace ini.'),
    };
  }

  return { success: true, data: data as InboundRequestRead };
}

export async function markInboundReviewed(
  id: string
): Promise<CrmResult<InboundRequestRead>> {
  const inboundRes = await getInboundRequestById(id);
  if (!inboundRes.success) return inboundRes;

  const current = inboundRes.data;
  if (current.status === 'CONVERTED') {
    return {
      success: false,
      error: createCrmError('CONFLICT', 'Inbound request sudah dikonversi dan tidak dapat diubah statusnya.'),
    };
  }

  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('inbound_requests')
    .update({
      status: 'REVIEWED',
    })
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .eq('status', current.status)
    .select('*')
    .maybeSingle();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  if (!data) {
    return {
      success: false,
      error: createCrmError(
        'CONFLICT',
        'Status inbound request telah berubah oleh proses lain. Muat ulang data dan coba lagi.'
      ),
    };
  }

  return { success: true, data: data as InboundRequestRead };
}

export async function rejectInboundRequest(
  id: string
): Promise<CrmResult<InboundRequestRead>> {
  const inboundRes = await getInboundRequestById(id);
  if (!inboundRes.success) return inboundRes;

  const current = inboundRes.data;
  if (current.status === 'CONVERTED') {
    return {
      success: false,
      error: createCrmError('CONFLICT', 'Inbound request sudah dikonversi dan tidak dapat ditolak.'),
    };
  }

  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('inbound_requests')
    .update({
      status: 'REJECTED',
    })
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .eq('status', current.status)
    .select('*')
    .maybeSingle();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  if (!data) {
    return {
      success: false,
      error: createCrmError(
        'CONFLICT',
        'Status inbound request telah berubah oleh proses lain. Muat ulang data dan coba lagi.'
      ),
    };
  }

  return { success: true, data: data as InboundRequestRead };
}

export async function archiveInboundRequest(
  id: string
): Promise<CrmResult<InboundRequestRead>> {
  const inboundRes = await getInboundRequestById(id);
  if (!inboundRes.success) return inboundRes;

  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('inbound_requests')
    .update({
      status: 'ARCHIVED',
    })
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as InboundRequestRead };
}

/**
 * Converts an Inbound Request into a CRM Lead via atomic PostgreSQL RPC.
 */
export async function convertInboundToLead(
  input: ConvertInboundToLeadInput
): Promise<CrmResult<{ lead: LeadRead; inbound: InboundRequestRead }>> {
  const validation = validateConvertInboundToLeadInput(input);
  if (!validation.valid) {
    return {
      success: false,
      error: createCrmError('VALIDATION_ERROR', validation.message, validation.field),
    };
  }

  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase.rpc('convert_inbound_to_lead', {
    p_inbound_request_id: input.inboundRequestId,
    p_title: input.title.trim(),
    p_client_id: input.clientId || null,
    p_estimated_value: input.estimatedValue ?? null,
    p_follow_up_date: input.followUpDate || null,
    p_notes: input.notes ? input.notes.trim() : null,
  });

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  const result = data as unknown as { lead: LeadRead; inbound: InboundRequestRead };
  return { success: true, data: result };
}
