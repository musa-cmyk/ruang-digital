/**
 * Sample websites built on licensed templates. Their source may not lie open in a public repository,
 * so only a locked copy is kept here; the build opens it with CONTOH_KEY and serves the finished pages.
 *   node tools/contoh-klien.mjs tutup <folder>   lock every .html in a folder
 *   node tools/contoh-klien.mjs buka             open them into the website (needs CONTOH_KEY)
 */
import { createCipheriv, createDecipheriv, createPrivateKey, createPublicKey, diffieHellman, generateKeyPairSync, hkdfSync, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { brotliCompressSync, brotliDecompressSync } from 'node:zlib';

const LOCKED = new URL('../apps/website/contoh-klien/', import.meta.url), OPEN = new URL('../apps/website/public/contoh/template/klien/', import.meta.url);
const derive = (privateKey, publicKey) => Buffer.from(hkdfSync('sha256', diffieHellman({ privateKey, publicKey }), Buffer.alloc(0), 'contoh-klien', 32));
const publicFrom = (raw) => createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b656e032100', 'hex'), raw]), format: 'der', type: 'spki' });
const rawPublic = (key) => key.export({ format: 'der', type: 'spki' }).subarray(-32);
const privateFrom = (hex) => createPrivateKey({ key: Buffer.concat([Buffer.from('302e020100300506032b656e04220420', 'hex'), Buffer.from(hex, 'hex')]), format: 'der', type: 'pkcs8' });

const [task, folder] = process.argv.slice(2);
if (task === 'kunci') {
  const { publicKey, privateKey } = generateKeyPairSync('x25519');
  mkdirSync(LOCKED, { recursive: true });
  writeFileSync(new URL('kunci-umum.txt', LOCKED), `${rawPublic(publicKey).toString('hex')}\n`);
  writeFileSync(folder, privateKey.export({ format: 'der', type: 'pkcs8' }).subarray(-32).toString('hex'), { mode: 0o600 });
} else if (task === 'tutup') {
  const to = publicFrom(Buffer.from(readFileSync(new URL('kunci-umum.txt', LOCKED), 'utf8').trim(), 'hex'));
  for (const name of readdirSync(folder).filter((file) => file.endsWith('.html'))) {
    const once = generateKeyPairSync('x25519'), iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', derive(once.privateKey, to), iv);
    const body = Buffer.concat([cipher.update(brotliCompressSync(readFileSync(`${folder}/${name}`))), cipher.final()]);
    writeFileSync(new URL(name.replace('.html', '.kunci'), LOCKED), Buffer.concat([rawPublic(once.publicKey), iv, cipher.getAuthTag(), body]));
  }
} else if (task === 'buka') {
  const key = process.env.CONTOH_KEY?.trim();
  if (!key || !existsSync(LOCKED)) { console.warn('contoh-klien: CONTOH_KEY is not set, the client samples are left out.'); process.exit(0); }
  mkdirSync(OPEN, { recursive: true });
  let count = 0;
  for (const name of readdirSync(LOCKED).filter((file) => file.endsWith('.kunci'))) {
    const data = readFileSync(new URL(name, LOCKED)), lock = createDecipheriv('aes-256-gcm', derive(privateFrom(key), publicFrom(data.subarray(0, 32))), data.subarray(32, 44));
    lock.setAuthTag(data.subarray(44, 60));
    writeFileSync(new URL(name.replace('.kunci', '.html'), OPEN), brotliDecompressSync(Buffer.concat([lock.update(data.subarray(60)), lock.final()])));
    count += 1;
  }
  console.log(`contoh-klien: ${count} pages opened`);
}
