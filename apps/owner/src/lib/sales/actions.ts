/**
 * @file apps/owner/src/lib/sales/actions.ts
 * @description Next.js Server Actions for Ruang Digital Sales (Services & Quotations)
 */

'use server';

import { revalidatePath } from 'next/cache';
import type {
  ServiceRead,
  ServicePackageRead,
  ServicePackageFeatureRead,
  QuotationRead,
  QuotationVersionRead,
  QuotationItemRead,
  CrmResult,
} from '@ruang-digital/types';
import {
  createService,
  updateService,
  archiveService,
  reactivateService,
  createServicePackage,
  updateServicePackage,
  archiveServicePackage,
  reactivateServicePackage,
  createPackageFeature,
  updatePackageFeature,
  deletePackageFeature,
} from './services-service';
import {
  createQuotation,
  issueQuotationVersion,
  createNewQuotationVersion,
  updateDraftQuotationVersion,
  addQuotationItem,
  updateQuotationItem,
  deleteQuotationItem,
  deleteQuotation,
  markQuotationPractice,
} from './quotations-service';

// =============================================================================
// SERVICES ACTIONS
// =============================================================================

export async function createServiceAction(
  rawInput: Record<string, unknown>
): Promise<CrmResult<ServiceRead>> {
  const result = await createService(rawInput);
  if (result.success) {
    revalidatePath('/sales/services');
  }
  return result;
}

export async function updateServiceAction(
  id: string,
  rawInput: Record<string, unknown>
): Promise<CrmResult<ServiceRead>> {
  const result = await updateService(id, rawInput);
  if (result.success) {
    revalidatePath('/sales/services');
    revalidatePath(`/sales/services/${id}`);
  }
  return result;
}

export async function archiveServiceAction(id: string): Promise<CrmResult<ServiceRead>> {
  const result = await archiveService(id);
  if (result.success) {
    revalidatePath('/sales/services');
    revalidatePath(`/sales/services/${id}`);
  }
  return result;
}

export async function reactivateServiceAction(id: string): Promise<CrmResult<ServiceRead>> {
  const result = await reactivateService(id);
  if (result.success) {
    revalidatePath('/sales/services');
    revalidatePath(`/sales/services/${id}`);
  }
  return result;
}

// =============================================================================
// SERVICE PACKAGES ACTIONS
// =============================================================================

export async function createServicePackageAction(
  rawInput: Record<string, unknown>
): Promise<CrmResult<ServicePackageRead>> {
  const result = await createServicePackage(rawInput);
  if (result.success) {
    revalidatePath('/sales/services');
    if (result.data.service_id) {
      revalidatePath(`/sales/services/${result.data.service_id}`);
    }
  }
  return result;
}

export async function updateServicePackageAction(
  id: string,
  rawInput: Record<string, unknown>
): Promise<CrmResult<ServicePackageRead>> {
  const result = await updateServicePackage(id, rawInput);
  if (result.success) {
    revalidatePath('/sales/services');
    if (result.data.service_id) {
      revalidatePath(`/sales/services/${result.data.service_id}`);
    }
  }
  return result;
}

export async function archiveServicePackageAction(
  id: string
): Promise<CrmResult<ServicePackageRead>> {
  const result = await archiveServicePackage(id);
  if (result.success) {
    revalidatePath('/sales/services');
  }
  return result;
}

export async function reactivateServicePackageAction(
  id: string
): Promise<CrmResult<ServicePackageRead>> {
  const result = await reactivateServicePackage(id);
  if (result.success) {
    revalidatePath('/sales/services');
  }
  return result;
}

// =============================================================================
// PACKAGE FEATURES ACTIONS
// =============================================================================

export async function createPackageFeatureAction(
  rawInput: Record<string, unknown>
): Promise<CrmResult<ServicePackageFeatureRead>> {
  const result = await createPackageFeature(rawInput);
  if (result.success) {
    revalidatePath('/sales/services');
  }
  return result;
}

export async function updatePackageFeatureAction(
  id: string,
  rawInput: Record<string, unknown>
): Promise<CrmResult<ServicePackageFeatureRead>> {
  const result = await updatePackageFeature(id, rawInput);
  if (result.success) {
    revalidatePath('/sales/services');
  }
  return result;
}

export async function deletePackageFeatureAction(
  id: string
): Promise<CrmResult<{ deleted: true }>> {
  const result = await deletePackageFeature(id);
  if (result.success) {
    revalidatePath('/sales/services');
  }
  return result;
}

// =============================================================================
// QUOTATIONS ACTIONS
// =============================================================================

export async function createQuotationAction(
  rawInput: Record<string, unknown>
): Promise<CrmResult<{ quotation: QuotationRead; initialVersion: QuotationVersionRead }>> {
  const result = await createQuotation(rawInput);
  if (result.success) {
    revalidatePath('/sales/quotations');
    if (result.data.quotation.lead_id) {
      revalidatePath(`/crm/leads/${result.data.quotation.lead_id}`);
    }
    if (result.data.quotation.client_id) {
      revalidatePath(`/crm/clients/${result.data.quotation.client_id}`);
    }
  }
  return result;
}

export async function createNewQuotationVersionAction(
  quotationId: string,
  sourceVersionId?: string | null
): Promise<CrmResult<QuotationVersionRead>> {
  const result = await createNewQuotationVersion(quotationId, sourceVersionId);
  if (result.success) {
    revalidatePath('/sales/quotations');
    revalidatePath(`/sales/quotations/${quotationId}`);
  }
  return result;
}

export async function updateDraftQuotationVersionAction(
  versionId: string,
  quotationId: string,
  rawInput: Record<string, unknown>
): Promise<CrmResult<QuotationVersionRead>> {
  const result = await updateDraftQuotationVersion(versionId, rawInput);
  if (result.success) {
    revalidatePath('/sales/quotations');
    revalidatePath(`/sales/quotations/${quotationId}`);
  }
  return result;
}

// =============================================================================
// QUOTATION ITEMS ACTIONS
// =============================================================================

export async function addQuotationItemAction(
  versionId: string,
  quotationId: string,
  rawInput: Record<string, unknown>
): Promise<CrmResult<QuotationItemRead>> {
  const result = await addQuotationItem(versionId, rawInput);
  if (result.success) {
    revalidatePath('/sales/quotations');
    revalidatePath(`/sales/quotations/${quotationId}`);
  }
  return result;
}

export async function updateQuotationItemAction(
  itemId: string,
  quotationId: string,
  rawInput: Record<string, unknown>
): Promise<CrmResult<QuotationItemRead>> {
  const result = await updateQuotationItem(itemId, rawInput);
  if (result.success) {
    revalidatePath('/sales/quotations');
    revalidatePath(`/sales/quotations/${quotationId}`);
  }
  return result;
}

export async function deleteQuotationItemAction(
  itemId: string,
  quotationId: string
): Promise<CrmResult<{ deleted: true }>> {
  const result = await deleteQuotationItem(itemId);
  if (result.success) {
    revalidatePath('/sales/quotations');
    revalidatePath(`/sales/quotations/${quotationId}`);
  }
  return result;
}

/** Revalidation derives the quotation ID from the trusted RPC response. */
export async function issueQuotationVersionAction(
  versionId: string
): Promise<CrmResult<{ quotation: QuotationRead; version: QuotationVersionRead }>> {
  const result = await issueQuotationVersion(versionId);
  if (result.success) {
    revalidatePath('/sales/quotations');
    revalidatePath(`/sales/quotations/${result.data.quotation.id}`);
  }
  return result;
}

export async function markQuotationPracticeAction(quotationId: string, practice: boolean): Promise<CrmResult<{ marked: true }>> {
  const result = await markQuotationPractice(quotationId, practice);
  if (result.success) { revalidatePath('/sales/quotations', 'layout'); revalidatePath('/finance', 'layout'); }
  return result;
}

export async function deleteQuotationAction(quotationId: string): Promise<CrmResult<{ deleted: true }>> {
  const result = await deleteQuotation(quotationId);
  if (result.success) revalidatePath('/sales/quotations', 'layout');
  return result;
}
