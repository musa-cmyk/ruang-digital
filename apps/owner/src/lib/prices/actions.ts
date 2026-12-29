'use server';

import { revalidatePath } from 'next/cache';
import type { PriceGroupId, PriceRow } from '@ruang-digital/business';
import type { CrmResult } from '@ruang-digital/types';
import * as service from './service';

async function refreshed(work: Promise<CrmResult<null>>): Promise<CrmResult<null>> {
  const result = await work;
  if (result.success) revalidatePath('/sales/prices');
  return result;
}

export async function savePriceAction(row: PriceRow) { return refreshed(service.savePrice(row)); }
export async function clearPriceAction(code: string) { return refreshed(service.clearPrice(code)); }
export async function startPromoAction(groups: PriceGroupId[], percent: number, from: string | null, until: string | null) { return refreshed(service.startPromo(groups, percent, from, until)); }
export async function stopPromosAction() { return refreshed(service.stopPromos()); }
