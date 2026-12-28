'use server';

import { revalidatePath } from 'next/cache';
import { saveProjectTracking } from './service';

export async function saveClientNoteAction(projectId: string, note: string) {
  const result = await saveProjectTracking(projectId, { client_note: note.trim().slice(0, 500) || null });
  if (result.success) revalidatePath('/projects', 'layout');
  return result;
}
export async function connectRequestAction(projectId: string, requestId: string | null) {
  const result = await saveProjectTracking(projectId, { inbound_request_id: requestId || null });
  if (result.success) revalidatePath('/projects', 'layout');
  return result;
}
