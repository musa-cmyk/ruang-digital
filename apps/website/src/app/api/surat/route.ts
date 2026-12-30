import type { NextRequest } from 'next/server';
import { sendClientMail } from '@/lib/client-mail';
import { UUID, reply } from '@/lib/visitor';

export const runtime = 'nodejs';
export const maxDuration = 30;

/** The control app knocks here with the number of a waiting email. Knowing the number is enough: it says nothing back about the email, and a sent one is never sent again. */
export async function POST(request: NextRequest) {
  let id: unknown;
  try { const raw = await request.text(); id = raw.length > 200 ? null : (JSON.parse(raw) as { id?: unknown }).id; } catch { id = null; }
  if (typeof id !== 'string' || !UUID.test(id)) return reply(400, { result: 'NOTHING' });
  try { return reply(200, { result: await sendClientMail(id) }); }
  catch (error) { console.error('client_mail_unreachable', error instanceof Error ? error.message : 'unknown'); return reply(503, { result: 'CONNECTION' }); }
}
