'use server';

import { revalidatePath } from 'next/cache';
import type { ClientMailKind } from '@ruang-digital/types';
import * as service from './service';

const fresh = <T extends { success: boolean }>(result: T): T => { if (result.success) revalidatePath('/', 'layout'); return result; };
export async function saveMailAccountAction(address: string, secret: string) { return fresh(await service.saveMailAccount(address, secret)); }
export async function removeMailAccountAction() { return fresh(await service.removeMailAccount()); }
export async function sendMailAction(kind: ClientMailKind, ref: string | null) { const result = await service.sendNow(kind, ref); revalidatePath('/', 'layout'); return result; }
