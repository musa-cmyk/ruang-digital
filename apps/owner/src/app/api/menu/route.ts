import { NextResponse } from 'next/server';
import { getAuthorizedWorkspace } from '@/lib/crm/auth';
import { loadMenuStatus } from '@/lib/dashboard/load-menu';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/** Numbers and marks for the menu. Asked after the page is there, so the page never waits for them. */
export async function GET() {
  const headers = { 'Cache-Control': 'private, no-store' };
  if (!(await getAuthorizedWorkspace(await createClient())).success) return NextResponse.json({}, { status: 401, headers });
  return NextResponse.json(await loadMenuStatus(), { headers });
}
