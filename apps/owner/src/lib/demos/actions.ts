'use server';

import { revalidatePath } from 'next/cache';
import { sendNow } from '../mails/service';
import * as service from './service';

const fresh = <T extends { success: boolean }>(result: T): T => { if (result.success) revalidatePath('/', 'layout'); return result; };
export async function setDemoAction(id: string, action: 'EXTEND' | 'CLOSE' | 'HANDLED') { return fresh(await service.setDemo(id, action)); }
export async function showDemoAction(id: string, name: string | null) { return fresh(await service.showDemo(id, name)); }
export async function deleteDemoAction(id: string) { return fresh(await service.deleteDemo(id)); }
/** The link follows by email at once. When that fails the row says so, and the demo itself is ready either way. */
export async function finishDemoAction(id: string, model: string, page: string) {
  const result = await service.finishDemo(id, model, page);
  if (result.success) await sendNow('DEMO', id);
  return fresh(result);
}
