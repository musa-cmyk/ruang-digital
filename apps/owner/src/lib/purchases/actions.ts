'use server';

import { revalidatePath } from 'next/cache';
import { withMails } from '../mails/after';
import * as service from './service';

export async function confirmPurchaseAction(id: string, method: string) { const result = await withMails(service.confirmPurchase(id, method)); if (result.success) revalidatePath('/', 'layout'); return result; }
export async function cancelPurchaseAction(id: string) { const result = await service.cancelPurchase(id); if (result.success) revalidatePath('/', 'layout'); return result; }
