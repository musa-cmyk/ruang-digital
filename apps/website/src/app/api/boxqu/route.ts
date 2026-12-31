import { NextResponse, type NextRequest } from 'next/server';
import { isBoxKind, searchBox } from '@/lib/boxqu';

export const runtime = 'nodejs';
/** The next cards of the store room. */
export async function GET(request: NextRequest) {
  const asked = request.nextUrl.searchParams, kind = asked.get('jenis'), start = Number(asked.get('mulai') ?? 0);
  if (!Number.isInteger(start) || start < 0 || start > 100_000) return NextResponse.json({ total: 0, items: [], meant: null, tags: [] }, { status: 400 });
  return NextResponse.json(await searchBox(isBoxKind(kind) ? kind : null, (asked.get('cari') ?? '').slice(0, 60), start), { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=120' } });
}
