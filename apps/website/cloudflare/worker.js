import { env, WorkerEntrypoint } from 'cloudflare:workers';
import site from 'vinext/server/fetch-handler';
import { answerOwner, morningText, OWNER_QUESTIONS } from '@ruang-digital/business';
import { callDatabase } from '../src/lib/database.ts';
import { backupText } from './backup.js';
import { notifyOwner } from './notify.js';

export * from 'vinext/server/fetch-handler';

const digest = () => callDatabase('get_owner_digest', {});

/** The site as before, plus one morning message to the owner. */
export default {
  ...site,
  fetch: (request, env, ctx) => site.fetch(request, env, ctx),
  async scheduled() {
    const backup = backupText(await env.BACKUP?.status().catch(() => null), new Date());
    const data = await digest().catch(() => null);
    if (!data) console.error('digest_failed');
    const parts = [data && morningText(data), backup].filter(Boolean);
    if (parts.length) await notifyOwner(parts.join('\n\n'));
  },
};

/** The Telegram Worker asks here, and only it can: an entrypoint like this has no public address. It checks that the owner is the one asking. */
export class OwnerDesk extends WorkerEntrypoint {
  async answer(question) {
    const data = await digest();
    return (data && answerOwner(String(question).slice(0, 1000), data)) ?? `Aku belum paham pertanyaannya. Coba salah satu ini:\n${OWNER_QUESTIONS.join('\n')}\n\nAtau tulis biasa, misalnya "siapa yang belum bayar?". Perintah AI Factory ada di /bantuan.`;
  }
}

/** The backup Worker asks here, and only it can. This site already holds the database key, so the key stays in one place. */
export class BackupSource extends WorkerEntrypoint {
  async data() { return ask('rest/v1/rpc/take_backup', { method: 'POST', body: '{}' }); }
  async files() { return ask('rest/v1/rpc/list_backup_files', { method: 'POST', body: '{}' }); }
  async file(bucket, name) { return ask(`storage/v1/object/${place(bucket, name)}`, {}); }
  async tryOut(body) { return ask('rest/v1/rpc/try_backup', { method: 'POST', body }); }
  /** Puts a lost file back. Never over one that is there. */
  async put(bucket, name, body, type, cache) { return ask(`storage/v1/object/${place(bucket, name)}`, { method: 'POST', body, type, headers: { 'x-upsert': 'false', ...(cache ? { 'Cache-Control': cache } : {}) } }); }
}
const place = (bucket, name) => [bucket, ...String(name).split('/')].map(encodeURIComponent).join('/');
const ask = (path, { method = 'GET', body, type = 'application/json', headers = {} }) => {
  const key = process.env.SUPABASE_SECRET_KEY;
  return fetch(`${process.env.SUPABASE_URL.replace(/\/$/, '')}/${path}`, { method, body, signal: AbortSignal.timeout(60_000), headers: { 'Content-Type': type, apikey: key, ...(key.startsWith('eyJ') || path.startsWith('storage/') ? { Authorization: `Bearer ${key}` } : {}), ...headers } });
};
