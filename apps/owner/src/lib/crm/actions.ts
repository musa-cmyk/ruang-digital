/**
 * @file apps/owner/src/lib/crm/actions.ts
 * @description Next.js Server Action entry points for Ruang Digital CRM (Clients, Leads, Inbox)
 */

'use server';

import { revalidatePath } from 'next/cache';
import type {
  ClientRead,
  ClientContactRead,
  ClientCommunicationRead,
  CreateClientInput,
  UpdateClientInput,
  CreateClientContactInput,
  UpdateClientContactInput,
  CreateClientCommunicationInput,
  UpdateClientCommunicationInput,
  LeadRead,
  LeadStatus,
  CreateLeadInput,
  UpdateLeadInput,
  ConvertInboundToLeadInput,
  InboundRequestRead,
  InboundRequestStatus,
  CrmResult,
} from '@ruang-digital/types';
import * as clientsService from './clients-service';
import * as leadsService from './leads-service';
import * as inboxService from './inbox-service';
import { removeArchivedRecord, type RemovableKind } from './remove-service';

export async function removeArchivedRecordAction(kind: RemovableKind, id: string): Promise<CrmResult<null>> {
  const result = await removeArchivedRecord(kind, id);
  if (result.success) revalidatePath('/', 'layout');
  return result;
}

// =============================================================================
// Client Actions
// =============================================================================

export async function listClientsAction(options?: {
  includeArchived?: boolean;
}): Promise<CrmResult<ClientRead[]>> {
  return clientsService.listClients(options);
}

export async function getClientByIdAction(id: string): Promise<CrmResult<ClientRead>> {
  return clientsService.getClientById(id);
}

export async function createClientAction(
  input: CreateClientInput
): Promise<CrmResult<ClientRead>> {
  const result = await clientsService.createClient(input);
  if (result.success) {
    revalidatePath('/crm/clients');
  }
  return result;
}

export async function updateClientAction(
  id: string,
  input: UpdateClientInput
): Promise<CrmResult<ClientRead>> {
  const result = await clientsService.updateClient(id, input);
  if (result.success) {
    revalidatePath('/crm/clients');
    revalidatePath(`/crm/clients/${id}`);
  }
  return result;
}

export async function archiveClientAction(id: string): Promise<CrmResult<ClientRead>> {
  const result = await clientsService.archiveClient(id);
  if (result.success) {
    revalidatePath('/crm/clients');
    revalidatePath(`/crm/clients/${id}`);
  }
  return result;
}

export async function reactivateClientAction(id: string): Promise<CrmResult<ClientRead>> {
  const result = await clientsService.reactivateClient(id);
  if (result.success) {
    revalidatePath('/crm/clients');
    revalidatePath(`/crm/clients/${id}`);
  }
  return result;
}

// =============================================================================
// Contact Actions
// =============================================================================

export async function listClientContactsAction(
  clientId: string
): Promise<CrmResult<ClientContactRead[]>> {
  return clientsService.listClientContacts(clientId);
}

export async function createClientContactAction(
  clientId: string,
  input: CreateClientContactInput
): Promise<CrmResult<ClientContactRead>> {
  const result = await clientsService.createClientContact(clientId, input);
  if (result.success) {
    revalidatePath(`/crm/clients/${clientId}`);
  }
  return result;
}

export async function updateClientContactAction(
  contactId: string,
  input: UpdateClientContactInput,
  clientId?: string
): Promise<CrmResult<ClientContactRead>> {
  const result = await clientsService.updateClientContact(contactId, input);
  if (result.success && clientId) {
    revalidatePath(`/crm/clients/${clientId}`);
  }
  return result;
}

export async function deleteClientContactAction(
  contactId: string,
  clientId?: string
): Promise<CrmResult<{ id: string; deleted: true }>> {
  const result = await clientsService.deleteClientContact(contactId);
  if (result.success && clientId) {
    revalidatePath(`/crm/clients/${clientId}`);
  }
  return result;
}

// =============================================================================
// Communication Actions
// =============================================================================

export async function listClientCommunicationsAction(
  clientId: string
): Promise<CrmResult<ClientCommunicationRead[]>> {
  return clientsService.listClientCommunications(clientId);
}

export async function createClientCommunicationAction(
  clientId: string,
  input: CreateClientCommunicationInput
): Promise<CrmResult<ClientCommunicationRead>> {
  const result = await clientsService.createClientCommunication(clientId, input);
  if (result.success) {
    revalidatePath(`/crm/clients/${clientId}`);
  }
  return result;
}

export async function updateClientCommunicationAction(
  communicationId: string,
  input: UpdateClientCommunicationInput,
  clientId?: string
): Promise<CrmResult<ClientCommunicationRead>> {
  const result = await clientsService.updateClientCommunication(communicationId, input);
  if (result.success && clientId) {
    revalidatePath(`/crm/clients/${clientId}`);
  }
  return result;
}

// =============================================================================
// Lead Actions
// =============================================================================

export async function listLeadsAction(options?: {
  status?: LeadStatus;
  includeArchived?: boolean;
}): Promise<CrmResult<LeadRead[]>> {
  return leadsService.listLeads(options);
}

export async function getLeadByIdAction(id: string): Promise<CrmResult<LeadRead>> {
  return leadsService.getLeadById(id);
}

export async function createLeadAction(
  input: CreateLeadInput
): Promise<CrmResult<LeadRead>> {
  const result = await leadsService.createLead(input);
  if (result.success) {
    revalidatePath('/crm/leads');
  }
  return result;
}

export async function updateLeadAction(
  id: string,
  input: UpdateLeadInput
): Promise<CrmResult<LeadRead>> {
  const result = await leadsService.updateLead(id, input);
  if (result.success) {
    revalidatePath('/crm/leads');
    revalidatePath(`/crm/leads/${id}`);
  }
  return result;
}

export async function changeLeadStatusAction(
  id: string,
  newStatus: LeadStatus,
  lostReason?: string
): Promise<CrmResult<LeadRead>> {
  const result = await leadsService.changeLeadStatus(id, newStatus, lostReason);
  if (result.success) {
    revalidatePath('/crm/leads');
    revalidatePath(`/crm/leads/${id}`);
  }
  return result;
}

export async function archiveLeadAction(id: string): Promise<CrmResult<LeadRead>> {
  const result = await leadsService.archiveLead(id);
  if (result.success) {
    revalidatePath('/crm/leads');
    revalidatePath(`/crm/leads/${id}`);
  }
  return result;
}

export async function reactivateLeadAction(id: string): Promise<CrmResult<LeadRead>> {
  const result = await leadsService.reactivateLead(id);
  if (result.success) {
    revalidatePath('/crm/leads');
    revalidatePath(`/crm/leads/${id}`);
  }
  return result;
}

// =============================================================================
// Inbox Actions
// =============================================================================

export async function listInboundRequestsAction(options?: {
  status?: InboundRequestStatus;
}): Promise<CrmResult<InboundRequestRead[]>> {
  return inboxService.listInboundRequests(options);
}

export async function getInboundRequestByIdAction(
  id: string
): Promise<CrmResult<InboundRequestRead>> {
  return inboxService.getInboundRequestById(id);
}

export async function markInboundReviewedAction(
  id: string
): Promise<CrmResult<InboundRequestRead>> {
  const result = await inboxService.markInboundReviewed(id);
  if (result.success) {
    revalidatePath('/inbox');
    revalidatePath(`/inbox/${id}`);
  }
  return result;
}

export async function rejectInboundRequestAction(
  id: string
): Promise<CrmResult<InboundRequestRead>> {
  const result = await inboxService.rejectInboundRequest(id);
  if (result.success) {
    revalidatePath('/inbox');
    revalidatePath(`/inbox/${id}`);
  }
  return result;
}

export async function archiveInboundRequestAction(
  id: string
): Promise<CrmResult<InboundRequestRead>> {
  const result = await inboxService.archiveInboundRequest(id);
  if (result.success) {
    revalidatePath('/inbox');
    revalidatePath(`/inbox/${id}`);
  }
  return result;
}

export async function convertInboundToLeadAction(
  input: ConvertInboundToLeadInput
): Promise<CrmResult<{ lead: LeadRead; inbound: InboundRequestRead }>> {
  const result = await inboxService.convertInboundToLead(input);
  if (result.success) {
    revalidatePath('/inbox');
    revalidatePath('/crm/leads');
  }
  return result;
}
