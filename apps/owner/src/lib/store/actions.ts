'use server';

import { revalidatePath } from 'next/cache';
import type { CrmResult } from '@ruang-digital/types';
import * as service from './service';

async function refreshed<T>(work: Promise<CrmResult<T>>): Promise<CrmResult<T>> {
  const result = await work;
  if (result.success) revalidatePath('/sales/store');
  return result;
}

export async function saveStoreProductAction(id: string | null, input: service.StoreProductInput) { return refreshed(service.saveStoreProduct(id, input)); }
export async function publishStoreProductAction(id: string, published: boolean) { return refreshed(service.publishStoreProduct(id, published)); }
export async function deleteStoreProductAction(id: string) { return refreshed(service.deleteStoreProduct(id)); }
