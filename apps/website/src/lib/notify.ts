import { pushOwner } from './push';

/** Tells the owner through Telegram and on his devices. Never stops the visitor's request. */
export async function notifyOwner(text: string): Promise<void> { await Promise.all([telegram(text), pushOwner(text, CONTROL_URL)]); }

/** Does nothing until both keys are set. */
async function telegram(text: string): Promise<void> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  try {
    const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(8000),
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text, link_preview_options: { is_disabled: true } }),
    });
    // The error text can repeat the address with the key in it, so only the status is logged.
    if (!response.ok) console.error('telegram_failed', response.status);
  } catch { console.error('telegram_unreachable'); }
}

export const CONTROL_URL = (process.env.CONTROL_APP_URL || 'https://ruang-digital-kontrol.vercel.app').replace(/\/$/, '');
