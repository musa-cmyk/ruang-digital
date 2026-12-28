import { type NextRequest } from 'next/server';
import { PHOTO_PLACES, type PhotoPlace } from '@ruang-digital/business';
import { getPhoto, isSlug } from '@/lib/invitation';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const none = () => new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });

/** One photo of a live invitation. Only the visitor's own browser keeps a copy. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ slug: string; place: string }> }) {
  const { slug, place } = await params;
  if (!isSlug(slug) || !(place in PHOTO_PLACES)) return none();
  const photo = await getPhoto(slug, null, place as PhotoPlace).catch(() => null);
  if (!photo) return none();
  return new Response(Buffer.from(photo.body, 'base64'), { headers: { 'Content-Type': photo.mime, 'Cache-Control': 'private, max-age=604800', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex' } });
}
