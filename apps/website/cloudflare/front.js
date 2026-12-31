/**
 * The door at ruangdigital-id.pages.dev. The site runs in the Worker "ruangdigital"; this small Worker passes requests on.
 * The free plan may stop a request that computes too long. When that happens this one tries again, then shows the last good copy.
 * Deployed on its own as the Pages project "ruangdigital-id". Bindings: SITE and OWNER_BOT (Workers), COPIES (KV).
 */
const PRIVATE = /^\/((api|bayar|penawaran|pesanan|testimoni|undangan|_next)(\/|$)|(beli|demo)\/[0-9a-f]{64})/;
// Both carry their own submission number, so the database keeps one record however often they arrive.
const REPEATABLE = /^\/(api\/inbound|ulasan)$/;
const HOURS_6 = 21_600;
const MAIN = 'ruangdigital-id.pages.dev';

async function ask(request, env, tries) {
  if (tries === 1) return env.SITE.fetch(request).catch(() => null);
  const body = request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer();
  let answer = null;
  for (let turn = 0; turn < tries; turn += 1) {
    try { answer = await env.SITE.fetch(new Request(request, body === undefined ? {} : { body })); } catch { answer = null; }
    if (answer && answer.status < 500) return answer;
  }
  return answer;
}

/** Keeps one copy per page and site version. The marker avoids writing the same page again for six hours. */
async function keep(path, answer, env) {
  const marker = new Request(`https://salinan.invalid/${answer.headers.get('x-vinext-build-id') ?? '-'}${path}`);
  if (await caches.default.match(marker)) return;
  await env.COPIES.put(`halaman:${path}`, await answer.text(), { expirationTtl: 60 * 60 * 24 * 60 });
  await caches.default.put(marker, new Response('1', { headers: { 'Cache-Control': `max-age=${HOURS_6}` } }));
}

/** At most one message every six hours. */
async function tell(path, env, shown) {
  if (await env.COPIES.get('kabar')) return;
  await env.COPIES.put('kabar', '1', { expirationTtl: HOURS_6 });
  await env.OWNER_BOT.notify(`Situs Ruang Digital gagal menyiapkan halaman ${path}.\n${shown ? 'Pengunjung tetap melihat salinan terakhirnya.' : 'Pengunjung melihat pesan galat.'}\nSampaikan ke Claude kalau pesan ini datang berulang.`);
}

export default {
  async fetch(incoming, env, context) {
    const { pathname, hostname } = new URL(incoming.url);
    // The site limits forms per visitor by this header, so it always carries the address Cloudflare saw.
    const request = new Request(incoming);
    request.headers.set('x-real-ip', incoming.headers.get('cf-connecting-ip') ?? 'unknown');
    // Test addresses of this project stay out of search engines.
    const hidden = hostname === MAIN ? {} : { 'X-Robots-Tag': 'noindex' };
    const page = request.method === 'GET' && !PRIVATE.test(pathname) && !request.headers.has('rsc') && (request.headers.get('accept') ?? '').includes('text/html');
    const quietly = (work) => context.waitUntil(work.catch((error) => console.error('salinan', error instanceof Error ? error.message : 'unknown')));
    const small = Number(request.headers.get('content-length') ?? Infinity) < 100_000;
    const answer = await ask(request, env, request.method === 'GET' || request.method === 'HEAD' ? 3 : REPEATABLE.test(pathname) && small ? 2 : 1);

    if (!answer || answer.status >= 500) {
      const copy = page ? await env.COPIES.get(`halaman:${pathname}`).catch(() => null) : null;
      if (page) quietly(tell(pathname, env, Boolean(copy)));
      if (copy) return new Response(copy, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Salinan': '1', ...hidden, 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' } });
      return answer ?? new Response('Situs sedang sibuk. Coba muat ulang sebentar lagi.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '10' } });
    }
    if (page && answer.status === 200 && (answer.headers.get('content-type') ?? '').startsWith('text/html')) quietly(keep(pathname, answer.clone(), env));
    const out = new Response(answer.body, answer);
    for (const [name, value] of Object.entries(hidden)) out.headers.set(name, value);
    return out;
  },
};
