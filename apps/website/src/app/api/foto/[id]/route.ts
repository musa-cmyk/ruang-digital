import { photoCopy } from '@/lib/photo';

export const runtime = 'nodejs';
export const maxDuration = 30;

/** A quiet grey surface, so a missing photo never shows as a broken picture. */
const EMPTY = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 10"><path fill="#C9CED6" d="M0 0h16v10H0z"/></svg>';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const photo = await photoCopy((await params).id).catch((error: unknown) => { console.error('photo_unreachable', error instanceof Error ? error.message : 'unknown'); return null; });
  // A sandboxed demo has no origin of its own, so the picture has to be open to every page.
  const open = { 'Access-Control-Allow-Origin': '*', 'Cross-Origin-Resource-Policy': 'cross-origin' };
  if (!photo || photo === 'KEPT') return new Response(EMPTY, { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'public, max-age=300', ...open } });
  return new Response(photo.body, { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable', ...open } });
}
