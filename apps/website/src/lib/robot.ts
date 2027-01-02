import { createHash } from 'node:crypto';
import { callDatabase } from './database';
import { reply } from './visitor';

export type PublicForm = 'INBOUND' | 'PURCHASE' | 'DEMO' | 'INVITATION' | 'REVIEW' | 'FEEDBACK';
/** UNPROVEN: no answer from the robot check, which also happens to people on a slow or strict connection. REFUSED: an answer that is used up, too old or made up. */
export type Proof = 'PROVEN' | 'UNPROVEN' | 'REFUSED';
export type Entry = 'OK' | 'AGAIN' | 'NETWORK' | 'UNPROVEN';

const CHECK = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
/** The visitor can do something about these. Any other code is our own or Cloudflare's trouble, and a visitor never pays for that. */
const THEIRS = ['timeout-or-duplicate', 'invalid-input-response'];

/** Asks Cloudflare Turnstile whether this answer came from a person. Never throws. */
export async function checkRobot(answer: unknown, submission: string): Promise<Proof> {
  if (answer === undefined || answer === null || answer === '') return 'UNPROVEN';
  if (typeof answer !== 'string' || answer.length > 2048) return 'REFUSED';
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) { console.error('robot_check_not_configured'); return 'UNPROVEN'; }
  // The same form may arrive twice after a lost connection. The same number here makes Cloudflare repeat its first verdict.
  const code = createHash('sha256').update(`${submission}|${answer}`).digest('hex');
  const again = `${code.slice(0, 8)}-${code.slice(8, 12)}-4${code.slice(13, 16)}-8${code.slice(17, 20)}-${code.slice(20, 32)}`;
  try {
    const response = await fetch(CHECK, { method: 'POST', cache: 'no-store', signal: AbortSignal.timeout(5000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secret, response: answer, idempotency_key: again }) });
    const verdict = (await response.json()) as { success?: boolean; 'error-codes'?: string[] };
    if (verdict.success === true) return 'PROVEN';
    const codes = verdict['error-codes'] ?? [];
    if (codes.some((item) => THEIRS.includes(item))) return 'REFUSED';
    console.error('robot_check_trouble', codes.join(',') || response.status);
  } catch (error) { console.error('robot_check_unreachable', error instanceof Error ? error.name : 'unknown'); }
  return 'UNPROVEN';
}

/** Every public form passes here once its contents are in order, before anything is saved. */
export async function enterForm(form: PublicForm, submission: string, network: string, answer: unknown): Promise<Entry> {
  const proof = await checkRobot(answer, submission);
  if (proof === 'REFUSED') return 'AGAIN';
  return callDatabase<'OK' | 'NETWORK' | 'UNPROVEN'>('enter_form', { p_form: form, p_submission: submission, p_network: network, p_proven: proof === 'PROVEN' });
}

export const ENTRY_WORDS: Record<Exclude<Entry, 'OK'>, string> = {
  AGAIN: 'Pemeriksaan keamanannya sudah kedaluwarsa. Coba tekan sekali lagi.',
  NETWORK: 'Hari ini sudah banyak kiriman dari jaringanmu. Coba lagi besok, atau hubungi kami lewat WhatsApp.',
  UNPROVEN: 'Pemeriksaan keamanan belum termuat di browsermu. Muat ulang halaman, coba browser lain, atau hubungi kami lewat WhatsApp.',
};
/** Null: come in. robot tells the page that a fresh check is worth one more try. */
export const turnedAway = (entry: Entry) => (entry === 'OK' ? null : reply(entry === 'AGAIN' ? 403 : 429, { message: ENTRY_WORDS[entry], ...(entry === 'AGAIN' ? { robot: true } : {}) }));
