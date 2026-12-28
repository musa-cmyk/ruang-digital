'use server';

import { revalidatePath } from 'next/cache';
import * as service from './service';

export async function startBriefAction(from: Parameters<typeof service.startBrief>[0]) {
  const result = await service.startBrief(from);
  if (result.success) revalidatePath('/sales/briefs', 'layout');
  return result;
}
export async function saveBriefAction(id: string, input: service.BriefInput) {
  const result = await service.saveBrief(id, input);
  if (result.success) revalidatePath('/sales/briefs', 'layout');
  return result;
}
export async function deleteBriefAction(id: string) {
  const result = await service.deleteBrief(id);
  if (result.success) revalidatePath('/sales/briefs', 'layout');
  return result;
}
export async function deleteClientFileAction(briefId: string, path: string) {
  const result = await service.deleteClientFile(briefId, path);
  if (result.success) revalidatePath('/sales/briefs', 'layout');
  return result;
}
