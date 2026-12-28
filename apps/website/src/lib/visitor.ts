import { createHmac } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const reply = (status: number, body: object) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Reads a small JSON message sent by a page of this site itself. Anything else gives null. */
export async function readOwnJson(request: NextRequest, limit: number): Promise<Record<string, unknown> | null> {
  try {
    if (new URL(request.headers.get('origin') ?? '').host !== request.headers.get('host')) return null;
    if (!request.headers.get('content-type')?.startsWith('application/json')) return null;
    const raw = await request.text();
    const input: unknown = raw.length > limit ? null : JSON.parse(raw);
    return input && typeof input === 'object' && !Array.isArray(input) ? (input as Record<string, unknown>) : null;
  } catch { return null; }
}

/** Codes that cannot be turned back into an address or a browser. */
export function anonymous(request: NextRequest, key: string) {
  const code = (value: string) => createHmac('sha256', key).update(value).digest('hex');
  return { code, ip: code(request.headers.get('x-real-ip') ?? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown') };
}
