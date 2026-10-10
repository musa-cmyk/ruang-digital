/**
 * @file apps/owner/src/lib/sales/services-service.ts
 * @description Canonical server-side data access layer for Ruang Digital Services, Service Packages, and Features
 */

import { createClient as createServerClient } from '../supabase/server';
import type {
  ServiceRead,
  ServicePackageRead,
  ServicePackageFeatureRead,
  CreateServiceInput,
  UpdateServiceInput,
  CreateServicePackageInput,
  UpdateServicePackageInput,
  CreatePackageFeatureInput,
  UpdatePackageFeatureInput,
  CrmResult,
} from '@ruang-digital/types';
import {
  validateCreateServiceInput,
  validateUpdateServiceInput,
  validateCreateServicePackageInput,
  validateUpdateServicePackageInput,
  validateCreatePackageFeatureInput,
  validateUpdatePackageFeatureInput,
} from '@ruang-digital/business';
import { createSalesError, mapDatabaseOrAuthError } from './errors';
import { getAuthorizedWorkspace } from '../crm/auth';

// =============================================================================
// SERVICES (CATALOG)
// =============================================================================

export async function listServices(options?: {
  includeArchived?: boolean;
}): Promise<CrmResult<ServiceRead[]>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  let query = supabase
    .from('services')
    .select('*')
    .eq('workspace_id', authRes.data.workspaceId)
    .order('created_at', { ascending: false });

  if (!options?.includeArchived) {
    query = query.is('archived_at', null);
  }

  const { data, error } = await query;
  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: (data as ServiceRead[]) || [] };
}

export async function getServiceById(id: string): Promise<CrmResult<ServiceRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .maybeSingle();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  if (!data) {
    return { success: false, error: createSalesError('NOT_FOUND', 'Layanan tidak ditemukan.') };
  }

  return { success: true, data: data as ServiceRead };
}

export async function createService(
  rawInput: Record<string, unknown>
): Promise<CrmResult<ServiceRead>> {
  const validation = validateCreateServiceInput(rawInput);
  if (!validation.success) return validation;

  const input: CreateServiceInput = validation.data;
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('services')
    .insert({
      workspace_id: authRes.data.workspaceId,
      name: input.name,
      category: input.category,
      pricing_type: input.pricing_type,
      internal_description: input.internal_description,
      public_title: input.public_title,
      public_description: input.public_description,
      starting_price: input.starting_price,
      estimated_duration_days: input.estimated_duration_days,
      default_revision_cycles: input.default_revision_cycles,
      is_public: input.is_public ?? false,
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ServiceRead };
}

export async function updateService(
  id: string,
  rawInput: Record<string, unknown>
): Promise<CrmResult<ServiceRead>> {
  const validation = validateUpdateServiceInput(rawInput);
  if (!validation.success) return validation;

  const input: UpdateServiceInput = validation.data;
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('services')
    .update(input)
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ServiceRead };
}

export async function archiveService(id: string): Promise<CrmResult<ServiceRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('services')
    .update({
      archived_at: new Date().toISOString(),
      is_active: false,
      is_public: false,
    })
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ServiceRead };
}

export async function reactivateService(id: string): Promise<CrmResult<ServiceRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('services')
    .update({
      archived_at: null,
      is_active: true,
      is_public: false, // never automatically public
    })
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ServiceRead };
}

// =============================================================================
// SERVICE PACKAGES
// =============================================================================

export async function listServicePackages(
  serviceId?: string,
  options?: { includeArchived?: boolean }
): Promise<CrmResult<ServicePackageRead[]>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  let query = supabase
    .from('service_packages')
    .select('*')
    .eq('workspace_id', authRes.data.workspaceId)
    .order('created_at', { ascending: false });

  if (serviceId) {
    query = query.eq('service_id', serviceId);
  }

  if (!options?.includeArchived) {
    query = query.is('archived_at', null);
  }

  const { data, error } = await query;
  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: (data as ServicePackageRead[]) || [] };
}

export async function createServicePackage(
  rawInput: Record<string, unknown>
): Promise<CrmResult<ServicePackageRead>> {
  const validation = validateCreateServicePackageInput(rawInput);
  if (!validation.success) return validation;

  const input: CreateServicePackageInput = validation.data;
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('service_packages')
    .insert({
      workspace_id: authRes.data.workspaceId,
      service_id: input.service_id,
      name: input.name,
      pricing_type: input.pricing_type,
      internal_description: input.internal_description,
      public_description: input.public_description,
      price: input.price,
      estimated_duration_days: input.estimated_duration_days,
      revision_cycles: input.revision_cycles ?? 3,
      is_public: input.is_public ?? false,
      is_active: true,
    })
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ServicePackageRead };
}

export async function updateServicePackage(
  id: string,
  rawInput: Record<string, unknown>
): Promise<CrmResult<ServicePackageRead>> {
  const validation = validateUpdateServicePackageInput(rawInput);
  if (!validation.success) return validation;

  const input: UpdateServicePackageInput = validation.data;
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('service_packages')
    .update(input)
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ServicePackageRead };
}

export async function archiveServicePackage(id: string): Promise<CrmResult<ServicePackageRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('service_packages')
    .update({
      archived_at: new Date().toISOString(),
      is_active: false,
      is_public: false,
    })
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ServicePackageRead };
}

export async function reactivateServicePackage(id: string): Promise<CrmResult<ServicePackageRead>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('service_packages')
    .update({
      archived_at: null,
      is_active: true,
      is_public: false,
    })
    .eq('id', id)
    .eq('workspace_id', authRes.data.workspaceId)
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ServicePackageRead };
}

// =============================================================================
// SERVICE PACKAGE FEATURES
// =============================================================================

export async function listPackageFeatures(
  packageId: string
): Promise<CrmResult<ServicePackageFeatureRead[]>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('service_package_features')
    .select('*')
    .eq('service_package_id', packageId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: (data as ServicePackageFeatureRead[]) || [] };
}

export async function createPackageFeature(
  rawInput: Record<string, unknown>
): Promise<CrmResult<ServicePackageFeatureRead>> {
  const validation = validateCreatePackageFeatureInput(rawInput);
  if (!validation.success) return validation;

  const input: CreatePackageFeatureInput = validation.data;
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('service_package_features')
    .insert({
      service_package_id: input.service_package_id,
      feature: input.feature,
      sort_order: input.sort_order ?? 0,
    })
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ServicePackageFeatureRead };
}

export async function updatePackageFeature(
  id: string,
  rawInput: Record<string, unknown>
): Promise<CrmResult<ServicePackageFeatureRead>> {
  const validation = validateUpdatePackageFeatureInput(rawInput);
  if (!validation.success) return validation;

  const input: UpdatePackageFeatureInput = validation.data;
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { data, error } = await supabase
    .from('service_package_features')
    .update(input)
    .eq('id', id)
    .select()
    .single();

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: data as ServicePackageFeatureRead };
}

export async function deletePackageFeature(id: string): Promise<CrmResult<{ deleted: true }>> {
  const supabase = await createServerClient();
  const authRes = await getAuthorizedWorkspace(supabase);
  if (!authRes.success) return authRes;

  const { error } = await supabase
    .from('service_package_features')
    .delete()
    .eq('id', id);

  if (error) {
    return { success: false, error: mapDatabaseOrAuthError(error) };
  }

  return { success: true, data: { deleted: true } };
}
