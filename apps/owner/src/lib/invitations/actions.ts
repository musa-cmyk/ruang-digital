'use server';

import { revalidatePath } from 'next/cache';
import type { CrmResult } from '@ruang-digital/types';
import * as service from './service';

async function refreshed(work: Promise<CrmResult<null>>): Promise<CrmResult<null>> {
  const result = await work;
  if (result.success) revalidatePath('/sales/invitations');
  return result;
}

export async function activateInvitationAction(id: string) { return refreshed(service.activateInvitation(id)); }
export async function hideInvitationAction(id: string, hidden: boolean) { return refreshed(service.hideInvitation(id, hidden === true)); }
export async function deleteInvitationAction(id: string) { return refreshed(service.deleteInvitation(id)); }
