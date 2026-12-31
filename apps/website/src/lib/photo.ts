import list from './photo-list.json';

/** Our own copies of the photos in the models. The models take them from Unsplash; a demo falls back on these. */
const KNOWN = new Set(list);
const BUCKET = 'foto-model';
export const PHOTO_IDS = list;

const base = () => { const url = process.env.SUPABASE_URL?.replace(/\/$/, ''), key = process.env.SUPABASE_SECRET_KEY; if (!url || !key) throw new Error('database_not_configured'); return { url: `${url}/storage/v1/object`, key }; };

/** The copy, or the original when there is no copy yet; that one is kept on the way. Null when neither answers. */
export async function photoCopy(id: string, keepOnly = false): Promise<Response | 'KEPT' | null> {
  if (!KNOWN.has(id)) return null;
  const { url, key } = base();
  const kept = await fetch(`${url}/public/${BUCKET}/${id}.webp`, { method: keepOnly ? 'HEAD' : 'GET', signal: AbortSignal.timeout(9000) }).catch(() => null);
  if (kept?.ok) return keepOnly ? 'KEPT' : kept;
  await kept?.body?.cancel().catch(() => undefined);
  const original = await fetch(`https://images.unsplash.com/${id}?w=1400&q=68&fm=webp&fit=max`, { signal: AbortSignal.timeout(12000) }).catch(() => null);
  if (!original?.ok || !original.headers.get('content-type')?.startsWith('image/')) return null;
  const bytes = await original.arrayBuffer();
  const saved = await fetch(`${url}/${BUCKET}/${id}.webp`, { method: 'POST', signal: AbortSignal.timeout(12000), headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'image/webp', 'Cache-Control': 'max-age=31536000', 'x-upsert': 'true' }, body: bytes }).catch(() => null);
  if (!saved?.ok) console.error('photo_copy_failed', saved?.status ?? 'unreachable');
  if (keepOnly) return saved?.ok ? 'KEPT' : null;
  return new Response(bytes, { headers: { 'Content-Type': 'image/webp' } });
}
