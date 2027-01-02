/**
 * The Worker "ruangdigital-cadangan": copies the database every night and the files every week into Workers KV.
 * Deployed on its own, with backup.js beside it. No public address. Cron: every five minutes from 02.00 to 02.55 in Jakarta, 19.00 to 19.55 UTC.
 * Bindings: SITE (ruangdigital, BackupSource), STORE (KV "ruangdigital-cadangan").
 */
import { WorkerEntrypoint } from 'cloudflare:workers';
import { step } from './backup.js';

export default { async scheduled(event, env) { await step(env, new Date(event.scheduledTime)); } };

/** The site's Worker reads this for the morning message. It gives dates and counts, never what is in a backup. */
export class BackupStatus extends WorkerEntrypoint {
  async status() { return this.env.STORE.get('catatan', 'json'); }
}
