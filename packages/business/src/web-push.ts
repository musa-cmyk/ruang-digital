/**
 * @file packages/business/src/web-push.ts
 * @description Sends a notification to an installed app or a browser (Web Push: RFC 8030, 8188, 8291 and 8292). Only the browser's own crypto, so it runs in Node and on Cloudflare.
 */

export interface PushDevice { endpoint: string; p256dh: string; auth: string }
/** `public_key` is a raw point, `private_key` the number belonging to it; both base64url. */
export interface PushKeys { public_key: string; private_key: string }
export interface PushMessage { title: string; body: string; /** A page of the control app. */ path: string }

type Bytes = Uint8Array<ArrayBuffer>;
const text = (value: string): Bytes => new TextEncoder().encode(value) as Bytes;
const join = (...parts: Uint8Array[]): Bytes => { const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0)); let at = 0; for (const part of parts) { out.set(part, at); at += part.length; } return out; };
export const toUrl64 = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const fromUrl64 = (value: string): Bytes => Uint8Array.from(atob(value.replace(/-/g, '+').replace(/_/g, '/')), (letter) => letter.charCodeAt(0));
const CURVE = { name: 'ECDH', namedCurve: 'P-256' } as const;

/** An address of a push service. Nothing else is ever called. */
export const isPushEndpoint = (value: unknown): value is string => {
  if (typeof value !== 'string' || value.length > 1000) return false;
  try { const { protocol, hostname, port } = new URL(value); return protocol === 'https:' && !port && /^(fcm\.googleapis\.com|([a-z0-9-]+\.)*notify\.windows\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com)$/.test(hostname); } catch { return false; }
};

export async function makePushKeys(): Promise<PushKeys> {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
  return { public_key: toUrl64(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey) as ArrayBuffer)), private_key: (await crypto.subtle.exportKey('jwk', pair.privateKey) as JsonWebKey).d! };
}

async function derive(secret: Bytes, salt: Bytes, info: Bytes, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}

/** Only the device itself can read the result. `fixed` is for the test with the published example. */
export async function sealPush(message: string, device: Pick<PushDevice, 'p256dh' | 'auth'>, fixed?: { salt: Bytes; pair: CryptoKeyPair }): Promise<Bytes> {
  const pair = fixed?.pair ?? await crypto.subtle.generateKey(CURVE, true, ['deriveBits']) as CryptoKeyPair;
  const salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16));
  const theirs = fromUrl64(device.p256dh), ours = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey) as ArrayBuffer);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, CURVE, false, []) } as EcdhKeyDeriveParams, pair.privateKey, 256));
  const secret = await derive(shared, fromUrl64(device.auth), join(text('WebPush: info\0'), theirs, ours), 32);
  const key = await crypto.subtle.importKey('raw', await derive(secret, salt, text('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const sealed = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: await derive(secret, salt, text('Content-Encoding: nonce\0'), 12) }, key, join(text(message), new Uint8Array([2]))));
  // Salt, record size 4096, then our public point.
  return join(salt, new Uint8Array([0, 0, 16, 0, ours.length]), ours, sealed);
}

/** Proves to the push service who is sending. Valid for twelve hours. */
export async function pushProof(endpoint: string, keys: PushKeys, contact: string, now = Date.now()): Promise<string> {
  const point = fromUrl64(keys.public_key), part = (value: object) => toUrl64(text(JSON.stringify(value)));
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: toUrl64(point.slice(1, 33)), y: toUrl64(point.slice(33, 65)), d: keys.private_key }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const claim = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: contact })}`;
  const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, text(claim)));
  return `vapid t=${claim}.${toUrl64(signature)}, k=${keys.public_key}`;
}

/** GONE: the app was removed or its permission taken back, so the device can be forgotten. */
export async function sendPush(device: PushDevice, message: PushMessage, keys: PushKeys, contact: string): Promise<'OK' | 'GONE' | 'FAILED'> {
  if (!isPushEndpoint(device.endpoint)) return 'FAILED';
  try {
    const body = await sealPush(JSON.stringify({ title: message.title.slice(0, 120), body: message.body.slice(0, 600), path: message.path }), device);
    const response = await fetch(device.endpoint, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000), headers: { Authorization: await pushProof(device.endpoint, keys, contact), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' }, body });
    return response.ok ? 'OK' : response.status === 404 || response.status === 410 ? 'GONE' : 'FAILED';
  } catch { return 'FAILED'; }
}

/** A message written for Telegram, as a notification: first line on top, the address becomes the page that opens. */
export function pushMessage(message: string, app: string): PushMessage {
  const links = [...message.matchAll(/https:\/\/\S+/g)].map((match) => match[0]);
  const link = links.find((address) => address === app || address.startsWith(`${app}/`));
  const lines = message.split('\n').map((line) => line.replace(/\s*(?:di|:)?\s*https:\/\/\S+/g, '').trim()).filter((line) => line && !/^(Buka|Lihat|Lihat di)$/.test(line));
  return { title: (lines[0] ?? 'Ruang Digital').replace(/\.$/, ''), body: lines.slice(1).join('\n'), path: link?.slice(app.length) || '/dashboard' };
}
