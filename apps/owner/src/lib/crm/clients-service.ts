/**
 * @file apps/owner/src/lib/crm/clients-service.ts
 * @description Canonical server-side data access layer for Ruang Digital Clients, Contacts, and Communications
 */

import { createClient as createServerClient } from '../supabase/server';
import type {
  Database,
  ClientRead,
  ClientContactRead,
  ClientCommunicationRead,
  CreateClientInput,
  UpdateClientInput,
  CreateClientContactInput,
  UpdateClientContactInput,
  CreateClientCommunicationInput,
  UpdateClientCommunicationInput,
  CrmResult,
} from '@ruang-digital/types';
import {
  validateCreateClientInput,
  validateUpdateClientInput,
  validateCreateContactInput,
  validateUpdateContactInput,
  validateCreateCommunicationInput,
  validateUpdateCommunicationInput,
} from '@ruang-digital/business';
import { createCrmError, mapDatabaseOrAuthError } from './errors';
import { getAuthorizedWorkspace } from './auth';

export async function listClients(options?: {
  includeArchived?: boolean;
}): Promise<CrmResult<ClientRead[]>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  let query = supabase
    .from('clients')
    .select('*')
    .eq('workspace_id', authRes.data.workspaceId)
    .order('created_at', { ascending: false });

  if (!options?.includeArchived) {
    query = query.eq('status', 'ACTIVE');
  }

  const { data, error } = await query;
  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: (data as ClientRead[]) || [] };
}

export async function getClientById(id: string): Promise<CrmResult<ClientRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('clients')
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
      error: createCrmError('NOT_FOUND', 'Klien tidak ditemukan dalam workspace ini.'),
    };
  }

  return { success: true, data: data as ClientRead };
}

export async function createClient(
  input: CreateClientInput
): Promise<CrmResult<ClientRead>> {
  const validation = validateCreateClientInput(input);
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
    .from('clients')
    .insert({
      workspace_id: authRes.data.workspaceId,
      name: input.name.trim(),
      type: input.type,
      email: input.email ? input.email.trim() : null,
      phone: input.phone ? input.phone.trim() : null,
      address: input.address ? input.address.trim() : null,
      tax_id: input.tax_id ? input.tax_id.trim() : null,
      notes: input.notes ? input.notes.trim() : null,
      status: 'ACTIVE',
    })
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ClientRead };
}

export async function updateClient(
  id: string,
  input: UpdateClientInput
): Promise<CrmResult<ClientRead>> {
  const validation = validateUpdateClientInput(input);
  if (!validation.valid) {
    return {
      success: false,
      error: createCrmError('VALIDATION_ERROR', validation.message, validation.field),
    };
  }

  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const updatePayload: Database['public']['Tables']['clients']['Update'] = {};
  if (input.name !== undefined) updatePayload.name = input.name.trim();
  if (input.type !== undefined) updatePayload.type = input.type;
  if (input.email !== undefined) updatePayload.email = input.email ? input.email.trim() : null;
  if (input.phone !== undefined) updatePayload.phone = input.phone ? input.phone.trim() : null;
  if (input.address !== undefined) updatePayload.address = input.address ? input.address.trim() : null;
  if (input.tax_id !== undefined) updatePayload.tax_id = input.tax_id ? input.tax_id.trim() : null;
  if (input.notes !== undefined) updatePayload.notes = input.notes ? input.notes.trim() : null;

  const { data, error } = await supabase
    .from('clients')
    .update(updatePayload)
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ClientRead };
}

export async function archiveClient(id: string): Promise<CrmResult<ClientRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('clients')
    .update({
      status: 'ARCHIVED',
      archived_at: new Date().toISOString(),
    })
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ClientRead };
}

export async function reactivateClient(id: string): Promise<CrmResult<ClientRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('clients')
    .update({
      status: 'ACTIVE',
      archived_at: null,
    })
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ClientRead };
}

// =============================================================================
// Contacts Sub-Service
// =============================================================================

export async function listClientContacts(
  clientId: string
): Promise<CrmResult<ClientContactRead[]>> {
  const clientRes = await getClientById(clientId);
  if (!clientRes.success) return clientRes;

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('client_contacts')
    .select('*')
    .eq('client_id', clientId)
    .order('is_primary', { ascending: false })
    .order('name', { ascending: true });

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: (data as ClientContactRead[]) || [] };
}

export async function createClientContact(
  clientId: string,
  input: CreateClientContactInput
): Promise<CrmResult<ClientContactRead>> {
  const clientRes = await getClientById(clientId);
  if (!clientRes.success) return clientRes;

  const validation = validateCreateContactInput(input);
  if (!validation.valid) {
    return {
      success: false,
      error: createCrmError('VALIDATION_ERROR', validation.message, validation.field),
    };
  }

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('client_contacts')
    .insert({
      client_id: clientId,
      name: input.name.trim(),
      position: input.position ? input.position.trim() : null,
      email: input.email ? input.email.trim() : null,
      phone: input.phone ? input.phone.trim() : null,
      is_primary: input.is_primary ?? false,
      notes: input.notes ? input.notes.trim() : null,
    })
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ClientContactRead };
}

export async function updateClientContact(
  contactId: string,
  input: UpdateClientContactInput
): Promise<CrmResult<ClientContactRead>> {
  const validation = validateUpdateContactInput(input);
  if (!validation.valid) {
    return {
      success: false,
      error: createCrmError('VALIDATION_ERROR', validation.message, validation.field),
    };
  }

  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const updatePayload: Database['public']['Tables']['client_contacts']['Update'] = {};
  if (input.name !== undefined) updatePayload.name = input.name.trim();
  if (input.position !== undefined) updatePayload.position = input.position ? input.position.trim() : null;
  if (input.email !== undefined) updatePayload.email = input.email ? input.email.trim() : null;
  if (input.phone !== undefined) updatePayload.phone = input.phone ? input.phone.trim() : null;
  if (input.is_primary !== undefined) updatePayload.is_primary = input.is_primary;
  if (input.notes !== undefined) updatePayload.notes = input.notes ? input.notes.trim() : null;

  const { data, error } = await supabase
    .from('client_contacts')
    .update(updatePayload)
    .eq('id', contactId)
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ClientContactRead };
}

export async function deleteClientContact(
  contactId: string
): Promise<CrmResult<{ id: string; deleted: true }>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('client_contacts')
    .delete()
    .eq('id', contactId)
    .select('id');

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  if (!data || data.length === 0) {
    return {
      success: false,
      error: createCrmError('NOT_FOUND', 'Kontak klien tidak ditemukan atau tidak memiliki izin.'),
    };
  }

  return { success: true, data: { id: contactId, deleted: true } };
}

// =============================================================================
// Communications Sub-Service
// =============================================================================

export async function listClientCommunications(
  clientId: string
): Promise<CrmResult<ClientCommunicationRead[]>> {
  const clientRes = await getClientById(clientId);
  if (!clientRes.success) return clientRes;

  const supabase = await createServerClient();
  const { data, error } = await supabase
    .from('client_communications')
    .select('*')
    .eq('client_id', clientId)
    .order('communication_at', { ascending: false });

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: (data as ClientCommunicationRead[]) || [] };
}

export async function createClientCommunication(
  clientId: string,
  input: CreateClientCommunicationInput
): Promise<CrmResult<ClientCommunicationRead>> {
  const clientRes = await getClientById(clientId);
  if (!clientRes.success) return clientRes;

  const validation = validateCreateCommunicationInput(input);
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
    .from('client_communications')
    .insert({
      client_id: clientId,
      channel: input.channel.trim(),
      type: input.type,
      summary: input.summary.trim(),
      follow_up_date: input.follow_up_date || null,
      communication_at: input.communication_at || new Date().toISOString(),
      project_id: input.project_id || null,
      lead_id: input.lead_id || null,
      created_by: authRes.data.userId,
    })
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ClientCommunicationRead };
}

export async function updateClientCommunication(
  communicationId: string,
  input: UpdateClientCommunicationInput
): Promise<CrmResult<ClientCommunicationRead>> {
  const validation = validateUpdateCommunicationInput(input);
  if (!validation.valid) {
    return {
      success: false,
      error: createCrmError('VALIDATION_ERROR', validation.message, validation.field),
    };
  }

  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const updatePayload: Database['public']['Tables']['client_communications']['Update'] = {};
  if (input.channel !== undefined) updatePayload.channel = input.channel.trim();
  if (input.type !== undefined) updatePayload.type = input.type;
  if (input.summary !== undefined) updatePayload.summary = input.summary.trim();
  if (input.follow_up_date !== undefined) updatePayload.follow_up_date = input.follow_up_date || null;
  if (input.communication_at !== undefined) updatePayload.communication_at = input.communication_at;
  if (input.project_id !== undefined) updatePayload.project_id = input.project_id || null;
  if (input.lead_id !== undefined) updatePayload.lead_id = input.lead_id || null;

  const { data, error } = await supabase
    .from('client_communications')
    .update(updatePayload)
    .eq('id', communicationId)
    .select('*')
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ClientCommunicationRead };
}
