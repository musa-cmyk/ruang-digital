/**
 * @file apps/owner/src/lib/crm/leads-service.ts
 * @description Canonical server-side data access layer for Ruang Digital Leads (CRM Pipeline)
 */

import { createClient as createServerClient } from '../supabase/server';
import type {
  Database,
  LeadRead,
  LeadStatus,
  CreateLeadInput,
  UpdateLeadInput,
  CrmResult,
} from '@ruang-digital/types';
import {
  validateCreateLeadInput,
  validateUpdateLeadInput,
  validateLeadStatusTransition,
} from '@ruang-digital/business';
import { createCrmError, mapDatabaseOrAuthError } from './errors';
import { getAuthorizedWorkspace } from './auth';

export async function listLeads(options?: {
  status?: LeadStatus;
  includeArchived?: boolean;
}): Promise<CrmResult<LeadRead[]>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  let query = supabase
    .from('leads')
    .select('*')
    .eq('workspace_id', authRes.data.workspaceId)
    .order('created_at', { ascending: false });

  if (options?.status) {
    query = query.eq('status', options.status);
  }

  if (!options?.includeArchived) {
    query = query.is('archived_at', null);
  }

  const { data, error } = await query;
  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: (data as LeadRead[]) || [] };
}

export async function getLeadById(id: string): Promise<CrmResult<LeadRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('leads')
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
      error: createCrmError('NOT_FOUND', 'Lead tidak ditemukan dalam workspace ini.'),
    };
  }

  return { success: true, data: data as LeadRead };
}

export async function createLead(
  input: CreateLeadInput
): Promise<CrmResult<LeadRead>> {
  const validation = validateCreateLeadInput(input);
  if (!validation.valid) {
    return {
      success: false,
      error: createCrmError('VALIDATION_ERROR', validation.message, validation.field),
    };
  }

  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('leads')
    .insert({
      workspace_id: authRes.data.workspaceId,
      title: input.title.trim(),
      contact_name: input.contact_name.trim(),
      source: input.source,
      client_id: input.client_id || null,
      contact_email: input.contact_email ? input.contact_email.trim() : null,
      contact_phone: input.contact_phone ? input.contact_phone.trim() : null,
      company_name: input.company_name ? input.company_name.trim() : null,
      estimated_value: input.estimated_value ?? null,
      follow_up_date: input.follow_up_date || null,
      notes: input.notes ? input.notes.trim() : null,
    })
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as LeadRead };
}

export async function updateLead(
  id: string,
  input: UpdateLeadInput
): Promise<CrmResult<LeadRead>> {
  const validation = validateUpdateLeadInput(input);
  if (!validation.valid) {
    return {
      success: false,
      error: createCrmError('VALIDATION_ERROR', validation.message, validation.field),
    };
  }

  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const updatePayload: Database['public']['Tables']['leads']['Update'] = {};
  if (input.title !== undefined) updatePayload.title = input.title.trim();
  if (input.contact_name !== undefined) updatePayload.contact_name = input.contact_name.trim();
  if (input.source !== undefined) updatePayload.source = input.source;
  if (input.client_id !== undefined) updatePayload.client_id = input.client_id || null;
  if (input.contact_email !== undefined) updatePayload.contact_email = input.contact_email ? input.contact_email.trim() : null;
  if (input.contact_phone !== undefined) updatePayload.contact_phone = input.contact_phone ? input.contact_phone.trim() : null;
  if (input.company_name !== undefined) updatePayload.company_name = input.company_name ? input.company_name.trim() : null;
  if (input.estimated_value !== undefined) updatePayload.estimated_value = input.estimated_value;
  if (input.follow_up_date !== undefined) updatePayload.follow_up_date = input.follow_up_date || null;
  if (input.lost_reason !== undefined) updatePayload.lost_reason = input.lost_reason ? input.lost_reason.trim() : null;
  if (input.notes !== undefined) updatePayload.notes = input.notes ? input.notes.trim() : null;

  const { data, error } = await supabase
    .from('leads')
    .update(updatePayload)
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as LeadRead };
}

export async function changeLeadStatus(
  id: string,
  newStatus: LeadStatus,
  lostReason?: string
): Promise<CrmResult<LeadRead>> {
  const currentLeadRes = await getLeadById(id);
  if (!currentLeadRes.success) return currentLeadRes;

  const current = currentLeadRes.data;

  // Validate pipeline transition
  const transitionValidation = validateLeadStatusTransition(current.status, newStatus, lostReason);
  if (!transitionValidation.valid) {
    return {
      success: false,
      error: createCrmError('VALIDATION_ERROR', transitionValidation.message, transitionValidation.field),
    };
  }

  // LOST invariant: requires lost_reason
  if (newStatus === 'LOST') {
    if (!lostReason || !lostReason.trim()) {
      return {
        success: false,
        error: createCrmError('VALIDATION_ERROR', 'Alasan kegagalan (lost_reason) wajib diisi jika status bernilai LOST.', 'lost_reason'),
      };
    }
  }

  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const updatePayload: Database['public']['Tables']['leads']['Update'] = {
    status: newStatus,
  };
  if (lostReason && lostReason.trim()) {
    updatePayload.lost_reason = lostReason.trim();
  }

  const { data, error } = await supabase
    .from('leads')
    .update(updatePayload)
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
        'Status lead telah berubah oleh proses lain. Muat ulang data dan coba lagi.'
      ),
    };
  }

  return { success: true, data: data as LeadRead };
}

export async function archiveLead(id: string): Promise<CrmResult<LeadRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('leads')
    .update({
      archived_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as LeadRead };
}

export async function reactivateLead(id: string): Promise<CrmResult<LeadRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('leads')
    .update({
      archived_at: null,
    })
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as LeadRead };
}
