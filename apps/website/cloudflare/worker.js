import { WorkerEntrypoint } from 'cloudflare:workers';
import site from 'vinext/server/fetch-handler';
import { answerOwner, morningText, OWNER_QUESTIONS } from '@ruang-digital/business';
import { callDatabase } from '../src/lib/database.ts';

export * from 'vinext/server/fetch-handler';

const digest = () => callDatabase('get_owner_digest', {});

/** The site as before, plus one morning message to the owner. */
export default {
  ...site,
  fetch: (request, env, ctx) => site.fetch(request, env, ctx),
  async scheduled(_event, env) {
    try {
      const data = await digest();
      if (!data) return console.error('digest_empty');
      const status = await env.OWNER_BOT.notify(morningText(data));
      if (status !== 200) console.error('digest_not_sent', status);
    } catch { console.error('digest_failed'); }
  },
};

/** The Telegram Worker asks here, and only it can: an entrypoint like this has no public address. It checks that the owner is the one asking. */
export class OwnerDesk extends WorkerEntrypoint {
  async answer(question) {
    const data = await digest();
    return (data && answerOwner(String(question).slice(0, 1000), data)) ?? `Aku belum paham pertanyaannya. Coba salah satu ini:\n${OWNER_QUESTIONS.join('\n')}\n\nAtau tulis biasa, misalnya "siapa yang belum bayar?". Perintah AI Factory ada di /bantuan.`;
  }
}
