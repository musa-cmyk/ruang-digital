'use server';

import { revalidatePath } from 'next/cache';
import type { CrmResult, RecordKind, WorkRecordValues } from '@ruang-digital/types';
import * as service from './service';

async function refreshed(work: Promise<CrmResult<null>>): Promise<CrmResult<null>> {
  const result = await work;
  if (result.success) revalidatePath('/', 'layout');
  return result;
}

export async function saveRecordAction(kind: RecordKind, id: string | null, input: WorkRecordValues) { return refreshed(service.saveRecord(kind, id, input)); }
export async function finishRecordAction(id: string) { return refreshed(service.finishRecord(id)); }
export async function tickRecordAction(id: string, index: number, done: boolean) { return refreshed(service.tickRecord(id, index, done)); }
export async function deleteRecordAction(id: string) { return refreshed(service.deleteRecord(id)); }
