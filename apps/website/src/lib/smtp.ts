import { connect } from 'node:tls';
import type { Mail, MailProblem } from '@ruang-digital/business';

/** Gmail's own server. Works from Node and from a Cloudflare Worker, so no mail package is needed. */
export const GMAIL = { host: 'smtp.gmail.com', port: 465 };
export class MailError extends Error { readonly problem: MailProblem; constructor(problem: MailProblem, detail: string) { super(`mail_${problem.toLowerCase()}_${detail}`); this.problem = problem; } }
export interface Letter { from: { name: string; address: string }; to: string; mail: Mail; file?: { name: string; bytes: Uint8Array } | null }

const base64 = (value: string | Uint8Array) => Buffer.from(value as Uint8Array).toString('base64');
const folded = (value: string | Uint8Array) => base64(value).replace(/.{76}/g, '$&\r\n');
/** Header text may hold letters outside ASCII, in pieces of at most 75 characters. */
const words = (text: string) => { const pieces: string[] = []; let piece = ''; for (const letter of text.replace(/[\r\n]+/g, ' ')) { if (Buffer.byteLength(piece + letter) > 42) { pieces.push(piece); piece = ''; } piece += letter; } return [...pieces, piece].map((part) => `=?UTF-8?B?${base64(part)}?=`).join('\r\n '); };

/** Everything between DATA and the closing dot. Base64 bodies never start a line with a dot. */
export function writeLetter({ from, to, mail, file }: Letter, id: string = crypto.randomUUID(), now = new Date()): string {
  const outer = `rd-${id}`, inner = `rd-isi-${id}`;
  const part = (type: string, body: string) => `Content-Type: ${type}; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${folded(body)}\r\n`;
  return [
    `From: ${words(from.name)} <${from.address}>`, `To: <${to}>`, `Subject: ${words(mail.subject)}`, `Date: ${now.toUTCString().replace('GMT', '+0000')}`, `Message-ID: <${id}@${from.address.split('@')[1]}>`, 'MIME-Version: 1.0', 'Auto-Submitted: auto-generated',
    `Content-Type: multipart/mixed; boundary="${outer}"`, '', `--${outer}`, `Content-Type: multipart/alternative; boundary="${inner}"`, '', `--${inner}`, `${part('text/plain', mail.text)}--${inner}`, `${part('text/html', mail.html)}--${inner}--`,
    ...(file ? [`--${outer}`, `Content-Type: application/pdf; name="${file.name}"`, 'Content-Transfer-Encoding: base64', `Content-Disposition: attachment; filename="${file.name}"`, '', folded(file.bytes)] : []), `--${outer}--`, '',
  ].join('\r\n');
}

export async function sendLetter(letter: Letter, secret: string, server = GMAIL, patience = 20_000): Promise<void> {
  if ([letter.from.address, letter.to].some((address) => /[\s<>]/.test(address))) throw new MailError('ADDRESS', 'unsafe');
  const socket = connect({ host: server.host, port: server.port, servername: server.host });
  let read = '', wake: (() => void) | null = null, broken: Error | null = null;
  const stop = (error: Error) => { broken ??= error; wake?.(); };
  const timer = setTimeout(() => stop(new Error('timeout')), patience);
  socket.on('data', (chunk: Buffer) => { read += chunk.toString('latin1'); wake?.(); });
  socket.on('error', (error: Error) => stop(error));
  socket.on('close', () => stop(new Error('closed')));
  /** One answer can be several lines; the last one has a space after its number. */
  const answer = async (): Promise<{ code: number; text: string }> => {
    for (;;) {
      const end = /^(\d{3}) [^\r\n]*\r?\n/m.exec(read);
      if (end) { const text = read.slice(0, end.index + end[0].length); read = read.slice(end.index + end[0].length); return { code: Number(end[1]), text }; }
      if (broken) throw new MailError('CONNECTION', broken.message.slice(0, 40));
      await new Promise<void>((resolve) => { wake = resolve; });
      wake = null;
    }
  };
  /** Only the number is kept: the answer can repeat an address. */
  const say = async (line: string | null, wanted: number, problem: MailProblem) => {
    if (line !== null) socket.write(`${line}\r\n`);
    const { code, text } = await answer();
    if (code !== wanted) throw new MailError(/5\.4\.5|4\.7\.28|5\.7\.1.*(limit|quota)/is.test(text) ? 'LIMIT' : code >= 400 && code < 500 ? 'CONNECTION' : problem, String(code));
  };
  try {
    await say(null, 220, 'CONNECTION');
    await say('EHLO ruangdigital', 250, 'CONNECTION');
    await say(`AUTH PLAIN ${base64(`\0${letter.from.address}\0${secret}`)}`, 235, 'LOGIN');
    await say(`MAIL FROM:<${letter.from.address}>`, 250, 'LOGIN');
    await say(`RCPT TO:<${letter.to}>`, 250, 'ADDRESS');
    await say('DATA', 354, 'CONTENT');
    await say(`${writeLetter(letter)}\r\n.`, 250, 'CONTENT');
    socket.write('QUIT\r\n');
  } finally { clearTimeout(timer); socket.end(); }
}
