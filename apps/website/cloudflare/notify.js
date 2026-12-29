import { env } from 'cloudflare:workers';
import { pushOwner } from '../src/lib/push.ts';

/** Takes the place of src/lib/notify.ts on Cloudflare. The bot's keys stay in the Telegram Worker, so this site never holds them. */
export async function notifyOwner(text) { await Promise.all([telegram(text), pushOwner(text, CONTROL_URL)]); }

async function telegram(text) {
  try {
    const status = await env.OWNER_BOT.notify(text);
    if (status !== 200) console.error('telegram_failed', status);
  } catch { console.error('telegram_unreachable'); }
}

export const CONTROL_URL = (process.env.CONTROL_APP_URL || 'https://ruang-digital-kontrol.vercel.app').replace(/\/$/, '');
