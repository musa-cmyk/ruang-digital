'use server';

import { revalidatePath } from 'next/cache';
import type { CrmResult } from '@ruang-digital/types';
import * as service from './service';

async function refreshed<T>(work: Promise<CrmResult<T>>): Promise<CrmResult<T>> {
  const result = await work;
  if (result.success) revalidatePath('/sales/boxqu');
  return result;
}

export async function putBoxFileAction(input: service.BoxFileInput) { return refreshed(service.putFile(input)); }
export async function saveBoxItemAction(id: string | null, input: service.BoxItemInput) { return refreshed(service.saveItem(id, input)); }
export async function publishBoxItemAction(id: string, shown: boolean) { return refreshed(service.publishItem(id, shown === true)); }
export async function deleteBoxItemAction(id: string) { return refreshed(service.deleteItem(id)); }
export async function createBoxKeyAction(holder: string, codes: string[], allTemplates: boolean, price: number) { return refreshed(service.createKey(holder, codes, allTemplates === true, price)); }
export async function closeBoxKeyAction(id: string, closed: boolean) { return refreshed(service.closeKey(id, closed === true)); }
