import { NextResponse } from 'next/server';
import { callDatabase } from '@/lib/database';

export const runtime = 'nodejs';
/** The QRIS for the support button. Asked for only when somebody opens it. */
export async function GET() {
  try {
    const qris = await callDatabase<{ payload: string; name: string } | null>('get_support_qris', {});
    return NextResponse.json({ qris }, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' } });
  } catch (error) {
    console.error('support_qris_unavailable', error instanceof Error ? error.message : 'unknown');
    return NextResponse.json({ qris: null }, { status: 503 });
  }
}
